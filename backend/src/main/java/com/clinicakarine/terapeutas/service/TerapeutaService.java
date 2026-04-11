package com.clinicakarine.terapeutas.service;

import com.clinicakarine.terapeutas.dto.TerapeutaRequest;
import com.clinicakarine.terapeutas.dto.TerapeutaResponse;
import com.clinicakarine.terapeutas.model.DadosBancarios;
import com.clinicakarine.terapeutas.model.Especialidade;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.EspecialidadeRepository;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TerapeutaService {

    private final TerapeutaRepository terapeutaRepository;
    private final EspecialidadeRepository especialidadeRepository;

    public List<TerapeutaResponse> listarTodos() {
        return terapeutaRepository.findAllWithEspecialidades().stream()
            .map(TerapeutaResponse::fromEntity)
            .toList();
    }

    public TerapeutaResponse buscarPorId(Long id) {
        Terapeuta t = terapeutaRepository.findByIdWithEspecialidades(id)
            .orElseThrow(() -> new EntityNotFoundException("Terapeuta não encontrado"));
        return TerapeutaResponse.fromEntity(t);
    }

    @Transactional
    public TerapeutaResponse criar(TerapeutaRequest req) {
        Terapeuta t = Terapeuta.builder()
            .nome(req.getNome())
            .cpf(req.getCpf())
            .registroConselho(req.getRegistroConselho())
            .telefone(req.getTelefone())
            .email(req.getEmail())
            .tipoContrato(req.getTipoContrato() != null
                ? Terapeuta.TipoContrato.valueOf(req.getTipoContrato()) : Terapeuta.TipoContrato.AUTONOMO)
            .valorPorSessao(req.getValorPorSessao())
            .dataPagamento(req.getDataPagamento() != null
                ? Terapeuta.DataPagamento.valueOf(req.getDataPagamento()) : Terapeuta.DataPagamento.ULTIMO_DIA_UTIL)
            .build();

        if (req.getDadosBancarios() != null) {
            var dbReq = req.getDadosBancarios();
            DadosBancarios db = DadosBancarios.builder()
                .terapeuta(t)
                .banco(dbReq.getBanco())
                .agencia(dbReq.getAgencia())
                .conta(dbReq.getConta())
                .tipoConta(dbReq.getTipoConta() != null
                    ? DadosBancarios.TipoConta.valueOf(dbReq.getTipoConta()) : DadosBancarios.TipoConta.CORRENTE)
                .pix(dbReq.getPix())
                .build();
            t.setDadosBancarios(db);
        }

        if (req.getEspecialidadeIds() != null && !req.getEspecialidadeIds().isEmpty()) {
            List<Especialidade> esps = especialidadeRepository.findAllById(req.getEspecialidadeIds());
            t.setEspecialidades(new HashSet<>(esps));
        }

        return TerapeutaResponse.fromEntity(terapeutaRepository.save(t));
    }

    @Transactional
    public TerapeutaResponse atualizar(Long id, TerapeutaRequest req) {
        Terapeuta t = findOrThrow(id);
        t.setNome(req.getNome());
        t.setCpf(req.getCpf());
        t.setRegistroConselho(req.getRegistroConselho());
        t.setTelefone(req.getTelefone());
        t.setEmail(req.getEmail());
        t.setValorPorSessao(req.getValorPorSessao());
        if (req.getTipoContrato() != null) {
            t.setTipoContrato(Terapeuta.TipoContrato.valueOf(req.getTipoContrato()));
        }
        if (req.getDataPagamento() != null) {
            t.setDataPagamento(Terapeuta.DataPagamento.valueOf(req.getDataPagamento()));
        }

        if (req.getEspecialidadeIds() != null) {
            List<Especialidade> esps = especialidadeRepository.findAllById(req.getEspecialidadeIds());
            t.setEspecialidades(new HashSet<>(esps));
        }

        return TerapeutaResponse.fromEntity(terapeutaRepository.save(t));
    }

    private Terapeuta findOrThrow(Long id) {
        return terapeutaRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Terapeuta não encontrado"));
    }
}
