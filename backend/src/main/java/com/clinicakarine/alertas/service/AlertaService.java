package com.clinicakarine.alertas.service;

import com.clinicakarine.alertas.dto.AlertaResponse;
import com.clinicakarine.alertas.model.Alerta;
import com.clinicakarine.alertas.repository.AlertaRepository;
import com.clinicakarine.financeiro.model.Lancamento;
import com.clinicakarine.financeiro.repository.LancamentoRepository;
import com.clinicakarine.glosas.model.Glosa;
import com.clinicakarine.glosas.repository.GlosaRepository;
import com.clinicakarine.pacientes.model.PacientePlano;
import com.clinicakarine.pacientes.repository.PacientePlanoRepository;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import jakarta.persistence.EntityNotFoundException;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class AlertaService {

    private final AlertaRepository alertaRepository;
    private final GlosaRepository glosaRepository;
    private final PacientePlanoRepository pacientePlanoRepository;
    private final LancamentoRepository lancamentoRepository;
    private final PlanoSaudeRepository planoSaudeRepository;

    // --- CRUD ---

    @Transactional(readOnly = true)
    public List<AlertaResponse> listar(boolean apenasNaoLidas) {
        List<Alerta> alertas = apenasNaoLidas
            ? alertaRepository.findByLidaFalseOrderByCreatedAtDesc()
            : alertaRepository.findAllByOrderByCreatedAtDesc();
        return alertas.stream().map(AlertaResponse::fromEntity).toList();
    }

    @Transactional(readOnly = true)
    public long contarNaoLidas() {
        return alertaRepository.countByLidaFalse();
    }

    @Transactional
    public AlertaResponse marcarLida(Long id) {
        Alerta a = alertaRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Alerta nao encontrado"));
        a.setLida(true);
        return AlertaResponse.fromEntity(alertaRepository.save(a));
    }

    @Transactional
    public void marcarTodasLidas() {
        List<Alerta> naoLidas = alertaRepository.findByLidaFalseOrderByCreatedAtDesc();
        naoLidas.forEach(a -> a.setLida(true));
        alertaRepository.saveAll(naoLidas);
    }

    // --- @Scheduled: gerar alertas ---

    @Scheduled(cron = "0 20 0 * * *")
    @SchedulerLock(name = "verificarPrazoFaturamento", lockAtLeastFor = "5m", lockAtMostFor = "10m")
    @Transactional
    public void verificarPrazoFaturamento() {
        List<PlanoSaude> planos = planoSaudeRepository.findByAtivoTrue();
        LocalDate hoje = LocalDate.now();

        for (PlanoSaude plano : planos) {
            int diaFat = plano.getPrazoFaturamentoDia();
            int diasRestantes = diaFat - hoje.getDayOfMonth();

            if (diasRestantes > 0 && diasRestantes <= 5) {
                if (!alertaRepository.existsByTipoAndEntityIdAndLidaFalse(
                        Alerta.Tipo.FATURAMENTO_PROXIMO, plano.getId())) {
                    alertaRepository.save(Alerta.builder()
                        .tipo(Alerta.Tipo.FATURAMENTO_PROXIMO)
                        .prioridade(diasRestantes <= 2 ? Alerta.Prioridade.ALTA : Alerta.Prioridade.MEDIA)
                        .titulo("Prazo de faturamento proximo")
                        .mensagem(plano.getNome() + " — faturamento vence em " + diasRestantes + " dia(s)")
                        .entityId(plano.getId())
                        .build());
                }
            }
        }
        log.info("Verificacao de prazo de faturamento concluida");
    }

    @Scheduled(cron = "0 25 0 * * *")
    @SchedulerLock(name = "verificarGlosasPendentes", lockAtLeastFor = "5m", lockAtMostFor = "10m")
    @Transactional
    public void verificarGlosasPendentes() {
        long pendentes = glosaRepository.countByStatus(Glosa.Status.PENDENTE);
        if (pendentes > 0) {
            // Um alerta por dia se houver glosas pendentes
            alertaRepository.save(Alerta.builder()
                .tipo(Alerta.Tipo.GLOSA_PENDENTE)
                .prioridade(pendentes > 10 ? Alerta.Prioridade.ALTA : Alerta.Prioridade.MEDIA)
                .titulo("Glosas pendentes de analise")
                .mensagem(pendentes + " glosa(s) pendente(s) aguardando contestacao ou aceite")
                .build());
        }
        log.info("Verificacao de glosas pendentes: {}", pendentes);
    }

    @Scheduled(cron = "0 30 0 * * *")
    @SchedulerLock(name = "verificarCarteirinhasVencendo", lockAtLeastFor = "5m", lockAtMostFor = "10m")
    @Transactional
    public void verificarCarteirinhasVencendo() {
        LocalDate limiteVencimento = LocalDate.now().plusDays(30);
        List<PacientePlano> planos = pacientePlanoRepository.findAll().stream()
            .filter(pp -> pp.getValidadeCarteirinha() != null
                && !pp.getValidadeCarteirinha().isBefore(LocalDate.now())
                && !pp.getValidadeCarteirinha().isAfter(limiteVencimento))
            .toList();

        for (PacientePlano pp : planos) {
            if (!alertaRepository.existsByTipoAndEntityIdAndLidaFalse(
                    Alerta.Tipo.CARTEIRINHA_VENCENDO, pp.getId())) {
                alertaRepository.save(Alerta.builder()
                    .tipo(Alerta.Tipo.CARTEIRINHA_VENCENDO)
                    .prioridade(Alerta.Prioridade.MEDIA)
                    .titulo("Carteirinha vencendo")
                    .mensagem("Carteirinha de " + pp.getPaciente().getNome()
                        + " (" + pp.getPlanoSaude().getNome() + ") vence em "
                        + pp.getValidadeCarteirinha())
                    .entityId(pp.getId())
                    .build());
            }
        }
        log.info("Verificacao de carteirinhas vencendo: {} encontradas", planos.size());
    }

    @Scheduled(cron = "0 35 0 * * *")
    @SchedulerLock(name = "verificarPagamentosAtrasados", lockAtLeastFor = "5m", lockAtMostFor = "10m")
    @Transactional
    public void verificarPagamentosAtrasados() {
        List<Lancamento> atrasados = lancamentoRepository
            .findByStatusAndDataVencimentoBefore(Lancamento.Status.ATRASADO, LocalDate.now().plusDays(1));

        int novos = 0;
        for (Lancamento l : atrasados) {
            if (!alertaRepository.existsByTipoAndEntityIdAndLidaFalse(
                    Alerta.Tipo.PAGAMENTO_ATRASADO, l.getId())) {
                alertaRepository.save(Alerta.builder()
                    .tipo(Alerta.Tipo.PAGAMENTO_ATRASADO)
                    .prioridade(Alerta.Prioridade.ALTA)
                    .titulo("Pagamento atrasado")
                    .mensagem(l.getDescricao() + " — R$ " + l.getValor()
                        + " vencido em " + l.getDataVencimento())
                    .entityId(l.getId())
                    .build());
                novos++;
            }
        }
        log.info("Verificacao de pagamentos atrasados: {} novos alertas", novos);
    }
}
