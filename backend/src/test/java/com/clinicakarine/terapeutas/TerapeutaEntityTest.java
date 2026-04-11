package com.clinicakarine.terapeutas;

import com.clinicakarine.terapeutas.model.Especialidade;
import com.clinicakarine.terapeutas.model.Terapeuta;
import com.clinicakarine.terapeutas.repository.EspecialidadeRepository;
import com.clinicakarine.terapeutas.repository.TerapeutaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.*;

@DataJpaTest
@ActiveProfiles("test")
class TerapeutaEntityTest {

    @Autowired
    private TerapeutaRepository terapeutaRepository;

    @Autowired
    private EspecialidadeRepository especialidadeRepository;

    private Terapeuta criarTerapeuta(String nome, String cpf) {
        return Terapeuta.builder()
            .nome(nome)
            .cpf(cpf)
            .valorPorSessao(new BigDecimal("150.00"))
            .build();
    }

    @Test
    void deveCriarTerapeutaComSucesso() {
        Terapeuta t = criarTerapeuta("Ana Fisio", "11111111111");
        Terapeuta salvo = terapeutaRepository.save(t);

        assertThat(salvo.getId()).isNotNull();
        assertThat(salvo.getNome()).isEqualTo("Ana Fisio");
        assertThat(salvo.getTipoContrato()).isEqualTo(Terapeuta.TipoContrato.AUTONOMO);
        assertThat(salvo.getDataPagamento()).isEqualTo(Terapeuta.DataPagamento.ULTIMO_DIA_UTIL);
        assertThat(salvo.isAtivo()).isTrue();
        assertThat(salvo.getCreatedAt()).isNotNull();
    }

    @Test
    void deveImpedirCpfDuplicado() {
        terapeutaRepository.save(criarTerapeuta("Ana Fisio", "11111111111"));

        assertThatThrownBy(() -> {
            terapeutaRepository.saveAndFlush(criarTerapeuta("Bruno Fisio", "11111111111"));
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void deveBuscarPorCpf() {
        terapeutaRepository.save(criarTerapeuta("Ana Fisio", "11111111111"));

        assertThat(terapeutaRepository.findByCpf("11111111111")).isPresent();
        assertThat(terapeutaRepository.findByCpf("99999999999")).isEmpty();
    }

    @Test
    void deveVerificarExistenciaPorCpf() {
        terapeutaRepository.save(criarTerapeuta("Ana Fisio", "11111111111"));

        assertThat(terapeutaRepository.existsByCpf("11111111111")).isTrue();
        assertThat(terapeutaRepository.existsByCpf("99999999999")).isFalse();
    }

    @Test
    void deveCriarEspecialidade() {
        Especialidade esp = especialidadeRepository.save(
            Especialidade.builder().nome("Fisioterapia").build()
        );

        assertThat(esp.getId()).isNotNull();
        assertThat(esp.getNome()).isEqualTo("Fisioterapia");
        assertThat(esp.isAtivo()).isTrue();
    }

    @Test
    void deveImpedirEspecialidadeDuplicada() {
        especialidadeRepository.save(Especialidade.builder().nome("Fisioterapia").build());

        assertThatThrownBy(() -> {
            especialidadeRepository.saveAndFlush(Especialidade.builder().nome("Fisioterapia").build());
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void deveVincularEspecialidadesAoTerapeuta() {
        Especialidade fisio = especialidadeRepository.save(Especialidade.builder().nome("Fisioterapia").build());
        Especialidade pilates = especialidadeRepository.save(Especialidade.builder().nome("Pilates").build());

        Terapeuta t = criarTerapeuta("Ana Fisio", "11111111111");
        t.getEspecialidades().add(fisio);
        t.getEspecialidades().add(pilates);
        terapeutaRepository.save(t);

        var encontrado = terapeutaRepository.findByIdWithEspecialidades(t.getId());
        assertThat(encontrado).isPresent();
        assertThat(encontrado.get().getEspecialidades()).hasSize(2);
    }

    @Test
    void deveListarApenasAtivos() {
        terapeutaRepository.save(criarTerapeuta("Ana Fisio", "11111111111"));
        Terapeuta inativo = criarTerapeuta("Bruno Fisio", "22222222222");
        inativo.setAtivo(false);
        terapeutaRepository.save(inativo);

        assertThat(terapeutaRepository.findByAtivoTrue()).hasSize(1);
    }
}
