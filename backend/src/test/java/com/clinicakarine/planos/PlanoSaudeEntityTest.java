package com.clinicakarine.planos;

import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.model.TabelaProcedimento;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.planos.repository.TabelaProcedimentoRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.*;

@DataJpaTest
@ActiveProfiles("test")
class PlanoSaudeEntityTest {

    @Autowired
    private PlanoSaudeRepository planoRepository;

    @Autowired
    private TabelaProcedimentoRepository procedimentoRepository;

    private PlanoSaude criarPlano(String nome) {
        return PlanoSaude.builder()
            .nome(nome)
            .prazoFaturamentoDia(15)
            .prazoPagamentoDias(30)
            .build();
    }

    @Test
    void deveCriarPlanoComSucesso() {
        PlanoSaude p = criarPlano("Unimed");
        PlanoSaude salvo = planoRepository.save(p);

        assertThat(salvo.getId()).isNotNull();
        assertThat(salvo.getNome()).isEqualTo("Unimed");
        assertThat(salvo.getTipo()).isEqualTo(PlanoSaude.Tipo.COOPERATIVA);
        assertThat(salvo.isAtivo()).isTrue();
        assertThat(salvo.getCreatedAt()).isNotNull();
        assertThat(salvo.getPrazoFaturamentoDia()).isEqualTo(15);
        assertThat(salvo.getPrazoPagamentoDias()).isEqualTo(30);
    }

    @Test
    void deveListarApenasAtivos() {
        planoRepository.save(criarPlano("Unimed"));
        PlanoSaude inativo = criarPlano("Bradesco");
        inativo.setAtivo(false);
        planoRepository.save(inativo);

        assertThat(planoRepository.findByAtivoTrue()).hasSize(1);
    }

    @Test
    void deveBuscarPorNome() {
        planoRepository.save(criarPlano("Unimed"));
        planoRepository.save(criarPlano("Bradesco Saude"));

        assertThat(planoRepository.findByNomeContainingIgnoreCase("unimed")).hasSize(1);
        assertThat(planoRepository.findByNomeContainingIgnoreCase("saude")).hasSize(1);
        assertThat(planoRepository.findByNomeContainingIgnoreCase("amil")).isEmpty();
    }

    @Test
    void deveCriarProcedimentoVinculadoAoPlano() {
        PlanoSaude plano = planoRepository.save(criarPlano("Unimed"));

        TabelaProcedimento proc = TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000470")
            .descricao("Sessao de fisioterapia")
            .valor(new BigDecimal("85.00"))
            .build();
        TabelaProcedimento salvo = procedimentoRepository.save(proc);

        assertThat(salvo.getId()).isNotNull();
        assertThat(salvo.getCodigoTuss()).isEqualTo("50000470");
        assertThat(salvo.getValor()).isEqualByComparingTo(new BigDecimal("85.00"));
        assertThat(salvo.isRequerAutorizacao()).isFalse();
        assertThat(salvo.isAtivo()).isTrue();
        assertThat(salvo.getPlano().getId()).isEqualTo(plano.getId());
    }

    @Test
    void deveImpedirCodigoTussDuplicadoNoMesmoPlano() {
        PlanoSaude plano = planoRepository.save(criarPlano("Unimed"));

        procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000470")
            .descricao("Sessao de fisioterapia")
            .valor(new BigDecimal("85.00"))
            .build());

        assertThatThrownBy(() -> {
            procedimentoRepository.saveAndFlush(TabelaProcedimento.builder()
                .plano(plano)
                .codigoTuss("50000470")
                .descricao("Outra descricao")
                .valor(new BigDecimal("90.00"))
                .build());
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void devePermitirMesmoCodigoTussEmPlanosDistintos() {
        PlanoSaude unimed = planoRepository.save(criarPlano("Unimed"));
        PlanoSaude bradesco = planoRepository.save(criarPlano("Bradesco"));

        procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(unimed)
            .codigoTuss("50000470")
            .descricao("Sessao fisioterapia")
            .valor(new BigDecimal("85.00"))
            .build());

        procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(bradesco)
            .codigoTuss("50000470")
            .descricao("Sessao fisioterapia")
            .valor(new BigDecimal("95.00"))
            .build());

        assertThat(procedimentoRepository.findByPlanoId(unimed.getId())).hasSize(1);
        assertThat(procedimentoRepository.findByPlanoId(bradesco.getId())).hasSize(1);
    }

    @Test
    void deveListarProcedimentosAtivosPorPlano() {
        PlanoSaude plano = planoRepository.save(criarPlano("Unimed"));

        procedimentoRepository.save(TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000470")
            .descricao("Sessao fisioterapia")
            .valor(new BigDecimal("85.00"))
            .build());

        TabelaProcedimento inativo = TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000489")
            .descricao("Sessao pilates")
            .valor(new BigDecimal("100.00"))
            .build();
        inativo.setAtivo(false);
        procedimentoRepository.save(inativo);

        assertThat(procedimentoRepository.findByPlanoIdAndAtivoTrue(plano.getId())).hasSize(1);
        assertThat(procedimentoRepository.findByPlanoId(plano.getId())).hasSize(2);
    }

    @Test
    void deveCriarProcedimentoComAutorizacao() {
        PlanoSaude plano = planoRepository.save(criarPlano("Unimed"));

        TabelaProcedimento proc = TabelaProcedimento.builder()
            .plano(plano)
            .codigoTuss("50000497")
            .descricao("Sessao hidroterapia")
            .valor(new BigDecimal("120.00"))
            .requerAutorizacao(true)
            .build();
        TabelaProcedimento salvo = procedimentoRepository.save(proc);

        assertThat(salvo.isRequerAutorizacao()).isTrue();
    }
}
