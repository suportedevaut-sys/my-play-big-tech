package com.clinicakarine.tiss.service;

import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.tiss.dto.FaturamentoPlanoResponse;
import com.clinicakarine.tiss.dto.GuiaTISSResponse;
import com.clinicakarine.tiss.dto.LoteTISSResponse;
import com.clinicakarine.tiss.model.FaturamentoPlano;
import com.clinicakarine.tiss.model.GuiaTISS;
import com.clinicakarine.tiss.model.LoteTISS;
import com.clinicakarine.tiss.repository.FaturamentoPlanoRepository;
import com.clinicakarine.tiss.repository.GuiaTISSRepository;
import com.clinicakarine.tiss.repository.LoteTISSRepository;
import jakarta.persistence.EntityNotFoundException;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class TissService {

    private final GuiaTISSRepository guiaRepository;
    private final LoteTISSRepository loteRepository;
    private final FaturamentoPlanoRepository faturamentoRepository;
    private final PlanoSaudeRepository planoRepository;

    // --- Guias ---

    @Transactional(readOnly = true)
    public List<GuiaTISSResponse> listarGuiasPendentes() {
        return guiaRepository.findByStatusAndLoteIsNull(GuiaTISS.Status.PENDENTE).stream()
            .map(GuiaTISSResponse::fromEntity)
            .toList();
    }

    // --- Lotes ---

    @Transactional
    public LoteTISSResponse gerarLote(Long planoId, String competencia) {
        PlanoSaude plano = planoRepository.findById(planoId)
            .orElseThrow(() -> new EntityNotFoundException("Plano não encontrado"));

        // Buscar guias pendentes sem lote para este plano
        List<GuiaTISS> guiasPendentes = guiaRepository.findByStatusAndLoteIsNull(GuiaTISS.Status.PENDENTE)
            .stream()
            .filter(g -> g.getPacientePlano().getPlanoSaude().getId().equals(planoId))
            .toList();

        if (guiasPendentes.isEmpty()) {
            throw new IllegalStateException("Nenhuma guia pendente para o plano " + plano.getNome());
        }

        // Gerar numero do lote
        String numeroLote = "L" + planoId + "-" + competencia.replace("-", "") + "-" +
            System.currentTimeMillis() % 10000;

        // Criar lote
        LoteTISS lote = LoteTISS.builder()
            .plano(plano)
            .competencia(competencia)
            .numeroLote(numeroLote)
            .build();

        lote = loteRepository.save(lote);

        // Vincular guias ao lote
        BigDecimal totalFaturado = BigDecimal.ZERO;
        for (GuiaTISS guia : guiasPendentes) {
            guia.setLote(lote);
            guia.setStatus(GuiaTISS.Status.ENVIADA);
            totalFaturado = totalFaturado.add(guia.getValorInformado());
        }
        guiaRepository.saveAll(guiasPendentes);

        // Gerar XML
        String xml = gerarXmlTiss(lote, guiasPendentes);
        lote.setXmlGerado(xml);
        lote.setStatus(LoteTISS.Status.ENVIADO);
        lote.setDataEnvio(LocalDate.now());
        lote = loteRepository.save(lote);

        // Criar ou atualizar FaturamentoPlano
        FaturamentoPlano faturamento = faturamentoRepository
            .findByPlanoIdAndCompetencia(planoId, competencia)
            .orElse(FaturamentoPlano.builder()
                .plano(plano)
                .competencia(competencia)
                .build());

        faturamento.setTotalFaturado(faturamento.getTotalFaturado().add(totalFaturado));
        faturamento.setDataEnvio(LocalDate.now());
        faturamento.setDataVencimento(LocalDate.now().plusDays(plano.getPrazoPagamentoDias()));
        faturamentoRepository.save(faturamento);

        return LoteTISSResponse.fromEntity(lote);
    }

    @Transactional(readOnly = true)
    public List<LoteTISSResponse> listarLotesPorPlano(Long planoId) {
        return loteRepository.findByPlanoIdOrderByCreatedAtDesc(planoId).stream()
            .map(LoteTISSResponse::fromEntity)
            .toList();
    }

    @Transactional(readOnly = true)
    public String downloadXml(Long loteId) {
        LoteTISS lote = loteRepository.findById(loteId)
            .orElseThrow(() -> new EntityNotFoundException("Lote não encontrado"));

        if (lote.getXmlGerado() == null) {
            throw new IllegalStateException("XML ainda não foi gerado para este lote");
        }

        return lote.getXmlGerado();
    }

    // --- Faturamentos ---

    @Transactional(readOnly = true)
    public List<FaturamentoPlanoResponse> listarFaturamentosPorPlano(Long planoId) {
        return faturamentoRepository.findByPlanoIdOrderByCompetenciaDesc(planoId).stream()
            .map(FaturamentoPlanoResponse::fromEntity)
            .toList();
    }

    @Transactional
    public FaturamentoPlanoResponse importarRetorno(Long faturamentoId, BigDecimal totalPago, BigDecimal totalGlosado) {
        FaturamentoPlano f = faturamentoRepository.findById(faturamentoId)
            .orElseThrow(() -> new EntityNotFoundException("Faturamento não encontrado"));

        f.setTotalPago(totalPago);
        f.setTotalGlosado(totalGlosado);
        f.setDataPagamento(LocalDate.now());

        if (totalGlosado.compareTo(BigDecimal.ZERO) == 0) {
            f.setStatus(FaturamentoPlano.Status.PAGO_TOTAL);
        } else {
            f.setStatus(FaturamentoPlano.Status.PAGO_PARCIAL);
        }

        return FaturamentoPlanoResponse.fromEntity(faturamentoRepository.save(f));
    }

    // --- @Scheduled: faturamentos atrasados e suspensão de plano ---

    @Scheduled(cron = "0 10 0 * * *")
    @SchedulerLock(name = "marcarFaturamentosAtrasados", lockAtLeastFor = "5m", lockAtMostFor = "10m")
    @Transactional
    public void marcarFaturamentosAtrasados() {
        List<FaturamentoPlano> vencidos = faturamentoRepository
            .findByStatusAndDataVencimentoBefore(FaturamentoPlano.Status.ENVIADO, LocalDate.now());

        if (vencidos.isEmpty()) {
            return;
        }

        for (FaturamentoPlano f : vencidos) {
            f.setStatus(FaturamentoPlano.Status.ATRASADO);
        }
        faturamentoRepository.saveAll(vencidos);
        log.info("Faturamentos marcados como ATRASADO: {}", vencidos.size());
    }

    @Scheduled(cron = "0 15 0 * * *")
    @SchedulerLock(name = "suspenderPlanosInadimplentes", lockAtLeastFor = "5m", lockAtMostFor = "10m")
    @Transactional
    public void suspenderPlanosInadimplentes() {
        List<PlanoSaude> planosAtivos = planoRepository.findByAtivoTrue().stream()
            .filter(p -> p.getStatusContrato() == PlanoSaude.StatusContrato.ATIVO)
            .toList();

        for (PlanoSaude plano : planosAtivos) {
            List<FaturamentoPlano> atrasados = faturamentoRepository
                .findByPlanoIdAndStatusOrderByCompetenciaDesc(plano.getId(), FaturamentoPlano.Status.ATRASADO);

            if (atrasados.size() >= 2 && saoConsecutivos(atrasados.get(0), atrasados.get(1))) {
                plano.setStatusContrato(PlanoSaude.StatusContrato.SUSPENSO);
                planoRepository.save(plano);
                log.info("Plano {} SUSPENSO por 2 competencias consecutivas atrasadas", plano.getNome());
            }
        }
    }

    private boolean saoConsecutivos(FaturamentoPlano f1, FaturamentoPlano f2) {
        YearMonth ym1 = YearMonth.parse(f1.getCompetencia());
        YearMonth ym2 = YearMonth.parse(f2.getCompetencia());
        return ym1.minusMonths(1).equals(ym2) || ym2.minusMonths(1).equals(ym1);
    }

    // --- Geração XML TISS simplificado ---

    private String gerarXmlTiss(LoteTISS lote, List<GuiaTISS> guias) {
        StringBuilder xml = new StringBuilder();
        xml.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        xml.append("<ans:mensagemTISS xmlns:ans=\"http://www.ans.gov.br/padroes/tiss/schemas\">\n");
        xml.append("  <ans:cabecalho>\n");
        xml.append("    <ans:identificacaoTransacao>\n");
        xml.append("      <ans:tipoTransacao>ENVIO_LOTE_GUIAS</ans:tipoTransacao>\n");
        xml.append("      <ans:sequencialTransacao>").append(lote.getNumeroLote()).append("</ans:sequencialTransacao>\n");
        xml.append("      <ans:dataRegistroTransacao>").append(LocalDate.now().format(DateTimeFormatter.ISO_DATE)).append("</ans:dataRegistroTransacao>\n");
        xml.append("    </ans:identificacaoTransacao>\n");
        xml.append("    <ans:destino>\n");
        xml.append("      <ans:registroANS>").append(lote.getPlano().getCodigoOperadoraAns() != null ? lote.getPlano().getCodigoOperadoraAns() : "").append("</ans:registroANS>\n");
        xml.append("    </ans:destino>\n");
        xml.append("  </ans:cabecalho>\n");
        xml.append("  <ans:prestadorParaOperadora>\n");
        xml.append("    <ans:loteGuias>\n");
        xml.append("      <ans:numeroLote>").append(lote.getNumeroLote()).append("</ans:numeroLote>\n");

        for (GuiaTISS guia : guias) {
            xml.append("      <ans:guiasSPSADT>\n");
            xml.append("        <ans:cabecalhoGuia>\n");
            xml.append("          <ans:numeroGuiaPrestador>").append(guia.getNumeroGuia()).append("</ans:numeroGuiaPrestador>\n");
            xml.append("        </ans:cabecalhoGuia>\n");
            xml.append("        <ans:dadosBeneficiario>\n");
            xml.append("          <ans:numeroCarteira>").append(guia.getPacientePlano().getNumeroCarteirinha()).append("</ans:numeroCarteira>\n");
            xml.append("          <ans:nomeBeneficiario>").append(guia.getAtendimento().getPaciente().getNome()).append("</ans:nomeBeneficiario>\n");
            xml.append("        </ans:dadosBeneficiario>\n");
            xml.append("        <ans:procedimentosRealizados>\n");
            xml.append("          <ans:codigoProcedimento>").append(guia.getProcedimento().getCodigoTuss()).append("</ans:codigoProcedimento>\n");
            xml.append("          <ans:descricaoProcedimento>").append(guia.getProcedimento().getDescricao()).append("</ans:descricaoProcedimento>\n");
            xml.append("          <ans:valorInformado>").append(guia.getValorInformado()).append("</ans:valorInformado>\n");
            xml.append("        </ans:procedimentosRealizados>\n");
            xml.append("      </ans:guiasSPSADT>\n");
        }

        xml.append("    </ans:loteGuias>\n");
        xml.append("  </ans:prestadorParaOperadora>\n");
        xml.append("</ans:mensagemTISS>\n");

        return xml.toString();
    }
}
