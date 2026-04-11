package com.clinicakarine.pacientes;

import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.pacientes.repository.PacienteRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.*;

@DataJpaTest
@ActiveProfiles("test")
class PacienteEntityTest {

    @Autowired
    private PacienteRepository pacienteRepository;

    private Paciente criarPaciente(String nome, String cpf) {
        return Paciente.builder()
            .nome(nome)
            .cpf(cpf)
            .telefone("11999999999")
            .email(nome.toLowerCase().replace(" ", "") + "@email.com")
            .dataNascimento(LocalDate.of(1990, 1, 15))
            .build();
    }

    @Test
    void deveCriarPacienteComSucesso() {
        Paciente paciente = criarPaciente("Maria Silva", "12345678901");
        Paciente salvo = pacienteRepository.save(paciente);

        assertThat(salvo.getId()).isNotNull();
        assertThat(salvo.getNome()).isEqualTo("Maria Silva");
        assertThat(salvo.getCpf()).isEqualTo("12345678901");
        assertThat(salvo.getCreatedAt()).isNotNull();
        assertThat(salvo.isAtivo()).isTrue();
        assertThat(salvo.getStatusFinanceiro()).isEqualTo(Paciente.StatusFinanceiro.EM_DIA);
    }

    @Test
    void deveImpedirCpfDuplicado() {
        pacienteRepository.save(criarPaciente("Maria Silva", "12345678901"));

        assertThatThrownBy(() -> {
            pacienteRepository.saveAndFlush(criarPaciente("Joao Santos", "12345678901"));
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void deveBuscarPorCpf() {
        pacienteRepository.save(criarPaciente("Maria Silva", "12345678901"));

        var encontrado = pacienteRepository.findByCpf("12345678901");
        assertThat(encontrado).isPresent();
        assertThat(encontrado.get().getNome()).isEqualTo("Maria Silva");

        var naoEncontrado = pacienteRepository.findByCpf("99999999999");
        assertThat(naoEncontrado).isEmpty();
    }

    @Test
    void deveBuscarPorNomeParcial() {
        pacienteRepository.save(criarPaciente("Maria Silva", "12345678901"));
        pacienteRepository.save(criarPaciente("Maria Santos", "12345678902"));
        pacienteRepository.save(criarPaciente("Joao Pereira", "12345678903"));

        var resultado = pacienteRepository.findByNomeContainingIgnoreCaseWithPlanos("maria");
        assertThat(resultado).hasSize(2);

        var vazio = pacienteRepository.findByNomeContainingIgnoreCaseWithPlanos("carlos");
        assertThat(vazio).isEmpty();
    }

    @Test
    void deveBuscarPorStatusFinanceiro() {
        Paciente emDia = criarPaciente("Maria Silva", "12345678901");
        Paciente inadimplente = criarPaciente("Joao Santos", "12345678902");
        inadimplente.setStatusFinanceiro(Paciente.StatusFinanceiro.INADIMPLENTE);

        pacienteRepository.save(emDia);
        pacienteRepository.save(inadimplente);

        var inadimplentes = pacienteRepository.findByStatusFinanceiro(Paciente.StatusFinanceiro.INADIMPLENTE);
        assertThat(inadimplentes).hasSize(1);
        assertThat(inadimplentes.get(0).getNome()).isEqualTo("Joao Santos");
    }

    @Test
    void deveVerificarExistenciaPorCpf() {
        pacienteRepository.save(criarPaciente("Maria Silva", "12345678901"));

        assertThat(pacienteRepository.existsByCpf("12345678901")).isTrue();
        assertThat(pacienteRepository.existsByCpf("99999999999")).isFalse();
    }

    @Test
    void isInadimplenteDeveRetornarCorreto() {
        Paciente paciente = criarPaciente("Maria Silva", "12345678901");
        assertThat(paciente.isInadimplente()).isFalse();

        paciente.setStatusFinanceiro(Paciente.StatusFinanceiro.INADIMPLENTE);
        assertThat(paciente.isInadimplente()).isTrue();
    }

    @Test
    void deveExigirNomeObrigatorio() {
        Paciente paciente = Paciente.builder().cpf("12345678901").build();

        assertThatThrownBy(() -> {
            pacienteRepository.saveAndFlush(paciente);
        }).isInstanceOf(Exception.class);
    }
}
