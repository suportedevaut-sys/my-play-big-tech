package com.clinicakarine.pacientes.service;

import com.clinicakarine.pacientes.dto.*;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.model.PacientePlano;
import com.clinicakarine.pacientes.repository.PacientePlanoRepository;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PacienteService {

    private final PacienteRepository pacienteRepository;
    private final PacientePlanoRepository pacientePlanoRepository;
    private final PlanoSaudeRepository planoSaudeRepository;

    public List<PacienteResponse> listarTodos() {
        return pacienteRepository.findAllWithPlanos().stream()
            .map(PacienteResponse::fromEntity)
            .toList();
    }

    public PacienteResponse buscarPorId(Long id) {
        Paciente paciente = pacienteRepository.findByIdWithPlanos(id)
            .orElseThrow(() -> new EntityNotFoundException("Paciente não encontrado"));
        return PacienteResponse.fromEntity(paciente);
    }

    public List<PacienteResponse> buscarPorTelefone(String telefone) {
        String digitos = telefone.replaceAll("[^\\d]", "");
        if (digitos.length() > 11 && digitos.startsWith("55")) {
            digitos = digitos.substring(2);
        }
        if (digitos.isEmpty()) {
            return List.of();
        }
        return pacienteRepository.findByTelefoneDigitos(digitos).stream()
            .map(p -> {
                Paciente comPlanos = pacienteRepository.findByIdWithPlanos(p.getId()).orElse(p);
                return PacienteResponse.fromEntity(comPlanos);
            })
            .toList();
    }

    public List<PacienteResponse> buscarPorNome(String nome) {
        String termoCpf = nome.replaceAll("[^\\d]", "");
        String termo = termoCpf.isEmpty() ? nome : termoCpf;
        return pacienteRepository.findByNomeOrCpfWithPlanos(termo).stream()
            .map(PacienteResponse::fromEntity)
            .toList();
    }

    @Transactional
    public PacienteResponse criar(PacienteRequest req) {
        if (pacienteRepository.existsByCpf(req.getCpf())) {
            throw new IllegalStateException("Ja existe um paciente cadastrado com este CPF");
        }
        Paciente paciente = Paciente.builder()
            .nome(req.getNome())
            .cpf(req.getCpf())
            .telefone(req.getTelefone())
            .email(req.getEmail())
            .dataNascimento(req.getDataNascimento())
            .endereco(req.getEndereco())
            .observacoes(req.getObservacoes())
            .build();
        return PacienteResponse.fromEntity(pacienteRepository.save(paciente));
    }

    @Transactional
    public PacienteResponse atualizar(Long id, PacienteRequest req) {
        Paciente paciente = findOrThrow(id);
        if (!paciente.getCpf().equals(req.getCpf()) && pacienteRepository.existsByCpf(req.getCpf())) {
            throw new IllegalStateException("Ja existe um paciente cadastrado com este CPF");
        }
        paciente.setNome(req.getNome());
        paciente.setCpf(req.getCpf());
        paciente.setTelefone(req.getTelefone());
        paciente.setEmail(req.getEmail());
        paciente.setDataNascimento(req.getDataNascimento());
        paciente.setEndereco(req.getEndereco());
        paciente.setObservacoes(req.getObservacoes());
        return PacienteResponse.fromEntity(pacienteRepository.save(paciente));
    }

    @Transactional
    public PacientePlanoResponse vincularPlano(Long pacienteId, PacientePlanoRequest req) {
        Paciente paciente = findOrThrow(pacienteId);
        PlanoSaude plano = planoSaudeRepository.findById(req.getPlanoSaudeId())
            .orElseThrow(() -> new EntityNotFoundException("Plano não encontrado"));

        PacientePlano pp = PacientePlano.builder()
            .paciente(paciente)
            .planoSaude(plano)
            .numeroCarteirinha(req.getNumeroCarteirinha())
            .validadeCarteirinha(req.getValidadeCarteirinha())
            .planoPrincipal(req.isPlanoPrincipal())
            .build();
        return PacientePlanoResponse.fromEntity(pacientePlanoRepository.save(pp));
    }

    public ValidacaoResponse validar(Long pacienteId) {
        Paciente paciente = findOrThrow(pacienteId);
        List<String> erros = new ArrayList<>();

        if (paciente.isInadimplente()) {
            erros.add("BLOQUEADO: paciente com pagamento pendente");
        }

        List<PacientePlano> planos = pacientePlanoRepository.findByPacienteId(pacienteId);
        for (PacientePlano pp : planos) {
            if (pp.isPlanoPrincipal() && pp.getValidadeCarteirinha().isBefore(LocalDate.now())) {
                erros.add("ALERTA: carteirinha vencida — " + pp.getPlanoSaude().getNome());
            }
        }

        return new ValidacaoResponse(erros.isEmpty(), erros);
    }

    private Paciente findOrThrow(Long id) {
        return pacienteRepository.findById(id)
            .orElseThrow(() -> new EntityNotFoundException("Paciente não encontrado"));
    }
}
