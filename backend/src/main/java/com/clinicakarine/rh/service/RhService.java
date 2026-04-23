package com.clinicakarine.rh.service;

import com.clinicakarine.rh.dto.ColaboradorRequest;
import com.clinicakarine.rh.dto.ColaboradorResponse;
import com.clinicakarine.rh.dto.HistoricoSalarialResponse;
import com.clinicakarine.rh.model.Colaborador;
import com.clinicakarine.rh.model.DadosBancarios;
import com.clinicakarine.rh.model.HistoricoSalarial;
import com.clinicakarine.rh.repository.ColaboradorRepository;
import com.clinicakarine.rh.repository.HistoricoSalarialRepository;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RhService {

    private final ColaboradorRepository colaboradorRepository;
    private final HistoricoSalarialRepository historicoRepository;
    private final TerapeutaRepository terapeutaRepository;

    @Transactional(readOnly = true)
    public List<ColaboradorResponse> listar(boolean apenasAtivos, String setor) {
        List<Colaborador> lista;
        if (apenasAtivos) {
            lista = colaboradorRepository.findByStatusInOrderByTerapeuta_Nome(
                List.of(Colaborador.Status.ATIVO, Colaborador.Status.FERIAS)
            );
        } else {
            lista = colaboradorRepository.findAll();
        }
        if (setor != null && !setor.isBlank()) {
            Colaborador.Setor s = Colaborador.Setor.valueOf(setor);
            lista = lista.stream().filter(c -> c.getSetor() == s).toList();
        }
        return lista.stream().map(ColaboradorResponse::fromEntity).toList();
    }

    @Transactional(readOnly = true)
    public ColaboradorResponse buscar(Long id) {
        return ColaboradorResponse.fromEntity(findOrThrow(id));
    }

    @Transactional
    public ColaboradorResponse admitir(ColaboradorRequest req) {
        Colaborador.ColaboradorBuilder builder = buildBase(req);

        if (req.getTerapeutaId() != null) {
            if (colaboradorRepository.existsByTerapeutaId(req.getTerapeutaId())) {
                throw new IllegalArgumentException("Terapeuta já possui vínculo de colaborador");
            }
            Terapeuta terapeuta = terapeutaRepository.findById(req.getTerapeutaId())
                .orElseThrow(() -> new EntityNotFoundException("Terapeuta não encontrado"));
            builder.terapeuta(terapeuta);
        } else {
            if (req.getNome() == null || req.getNome().isBlank()) {
                throw new IllegalArgumentException("Nome é obrigatório para colaborador não-terapeuta");
            }
        }

        Colaborador colaborador = builder.build();

        if (req.getDadosBancarios() != null) {
            DadosBancarios db = buildDadosBancarios(req.getDadosBancarios(), colaborador);
            colaborador.setDadosBancarios(db);
        }

        return ColaboradorResponse.fromEntity(colaboradorRepository.save(colaborador));
    }

    private Colaborador.ColaboradorBuilder buildBase(ColaboradorRequest req) {
        return Colaborador.builder()
            .nome(req.getNome())
            .cpf(req.getCpf())
            .cargo(req.getCargo())
            .setor(req.getSetor() != null
                ? Colaborador.Setor.valueOf(req.getSetor())
                : Colaborador.Setor.TERAPIA)
            .tipoContrato(Colaborador.TipoContrato.valueOf(req.getTipoContrato()))
            .valorPorSessao(req.getValorPorSessao())
            .salarioFixo(req.getSalarioFixo())
            .cargaHorariaSemanal(req.getCargaHorariaSemanal())
            .dataAdmissao(req.getDataAdmissao())
            .dataPagamento(req.getDataPagamento() != null
                ? Colaborador.DataPagamento.valueOf(req.getDataPagamento())
                : Colaborador.DataPagamento.ULTIMO_DIA_UTIL)
            .status(Colaborador.Status.ATIVO)
            .observacoes(req.getObservacoes());
    }

    @Transactional
    public ColaboradorResponse atualizar(Long id, ColaboradorRequest req) {
        Colaborador colaborador = findOrThrow(id);

        if (req.getValorPorSessao() != null) {
            BigDecimal anterior = colaborador.getValorPorSessao();
            if (anterior == null || anterior.compareTo(req.getValorPorSessao()) != 0) {
                HistoricoSalarial historico = HistoricoSalarial.builder()
                    .colaborador(colaborador)
                    .valorAnterior(anterior)
                    .valorNovo(req.getValorPorSessao())
                    .motivo("Atualização de contrato")
                    .build();
                historicoRepository.save(historico);
                colaborador.setValorPorSessao(req.getValorPorSessao());
            }
        }

        if (req.getSalarioFixo() != null) {
            colaborador.setSalarioFixo(req.getSalarioFixo());
        }
        if (req.getNome() != null) colaborador.setNome(req.getNome());
        if (req.getCpf() != null) colaborador.setCpf(req.getCpf());
        if (req.getCargo() != null) colaborador.setCargo(req.getCargo());
        if (req.getSetor() != null) colaborador.setSetor(Colaborador.Setor.valueOf(req.getSetor()));
        if (req.getTipoContrato() != null) {
            colaborador.setTipoContrato(Colaborador.TipoContrato.valueOf(req.getTipoContrato()));
        }
        if (req.getCargaHorariaSemanal() != null) {
            colaborador.setCargaHorariaSemanal(req.getCargaHorariaSemanal());
        }
        if (req.getDataPagamento() != null) {
            colaborador.setDataPagamento(Colaborador.DataPagamento.valueOf(req.getDataPagamento()));
        }
        if (req.getObservacoes() != null) {
            colaborador.setObservacoes(req.getObservacoes());
        }

        if (req.getDadosBancarios() != null) {
            if (colaborador.getDadosBancarios() != null) {
                updateDadosBancarios(colaborador.getDadosBancarios(), req.getDadosBancarios());
            } else {
                DadosBancarios db = buildDadosBancarios(req.getDadosBancarios(), colaborador);
                colaborador.setDadosBancarios(db);
            }
        }

        return ColaboradorResponse.fromEntity(colaboradorRepository.save(colaborador));
    }

    @Transactional
    public ColaboradorResponse demitir(Long id, LocalDate dataDemissao) {
        Colaborador colaborador = findOrThrow(id);
        if (colaborador.getStatus() == Colaborador.Status.INATIVO) {
            throw new IllegalStateException("Colaborador já está inativo");
        }
        colaborador.setDataDemissao(dataDemissao != null ? dataDemissao : LocalDate.now());
        colaborador.setStatus(Colaborador.Status.INATIVO);
        return ColaboradorResponse.fromEntity(colaboradorRepository.save(colaborador));
    }

    @Transactional
    public ColaboradorResponse reativar(Long id) {
        Colaborador colaborador = findOrThrow(id);
        if (colaborador.getStatus() != Colaborador.Status.INATIVO) {
            throw new IllegalStateException("Colaborador não está inativo");
        }
        colaborador.setDataDemissao(null);
        colaborador.setStatus(Colaborador.Status.ATIVO);
        return ColaboradorResponse.fromEntity(colaboradorRepository.save(colaborador));
    }

    @Transactional(readOnly = true)
    public List<HistoricoSalarialResponse> historicoSalarial(Long colaboradorId) {
        findOrThrow(colaboradorId);
        return historicoRepository.findByColaboradorIdOrderByDataAlteracaoDesc(colaboradorId)
            .stream().map(HistoricoSalarialResponse::fromEntity).toList();
    }

    private Colaborador findOrThrow(Long id) {
        return colaboradorRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Colaborador não encontrado"));
    }

    private DadosBancarios buildDadosBancarios(ColaboradorRequest.DadosBancariosRequest req, Colaborador colaborador) {
        return DadosBancarios.builder()
            .colaborador(colaborador)
            .banco(req.getBanco())
            .agencia(req.getAgencia())
            .conta(req.getConta())
            .tipoConta(req.getTipoConta() != null
                ? DadosBancarios.TipoConta.valueOf(req.getTipoConta())
                : DadosBancarios.TipoConta.CORRENTE)
            .pix(req.getPix())
            .build();
    }

    private void updateDadosBancarios(DadosBancarios db, ColaboradorRequest.DadosBancariosRequest req) {
        if (req.getBanco() != null) db.setBanco(req.getBanco());
        if (req.getAgencia() != null) db.setAgencia(req.getAgencia());
        if (req.getConta() != null) db.setConta(req.getConta());
        if (req.getTipoConta() != null) db.setTipoConta(DadosBancarios.TipoConta.valueOf(req.getTipoConta()));
        if (req.getPix() != null) db.setPix(req.getPix());
    }
}
