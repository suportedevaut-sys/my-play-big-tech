package com.clinicakarine.config;

import com.clinicakarine.core.model.User;
import com.clinicakarine.core.repository.UserRepository;
import com.clinicakarine.financeiro.model.CategoriaLancamento;
import com.clinicakarine.financeiro.repository.CategoriaLancamentoRepository;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.planos.model.TabelaProcedimento;
import com.clinicakarine.planos.repository.PlanoSaudeRepository;
import com.clinicakarine.planos.repository.TabelaProcedimentoRepository;
import com.clinicakarine.prontuarios.model.CampoModelo;
import com.clinicakarine.prontuarios.model.ProntuarioModelo;
import com.clinicakarine.prontuarios.repository.ProntuarioModeloRepository;
import com.clinicakarine.terapeutas.model.Especialidade;
import com.clinicakarine.terapeutas.repository.EspecialidadeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataLoader implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EspecialidadeRepository especialidadeRepository;
    private final PlanoSaudeRepository planoRepository;
    private final TabelaProcedimentoRepository procedimentoRepository;
    private final CategoriaLancamentoRepository categoriaLancamentoRepository;
    private final ProntuarioModeloRepository prontuarioModeloRepository;

    private static final List<String> ESPECIALIDADES = List.of(
        "Hidroginastica",
        "Estimulacao Motora Aquatica",
        "Hidroterapia",
        "Fisioterapia",
        "Nutricao",
        "Psicopedagogia",
        "Pilates",
        "Musculacao Terapeutica"
    );

    @Override
    public void run(String... args) {
        if (!userRepository.existsByEmail("admin@clinicakarine.com")) {
            User admin = User.builder()
                .email("admin@clinicakarine.com")
                .password(passwordEncoder.encode("admin123"))
                .nome("Karine (Admin)")
                .role(User.Role.ADMIN)
                .build();
            userRepository.save(admin);
            log.info("Superuser criado: admin@clinicakarine.com / admin123");
        }

        for (String nome : ESPECIALIDADES) {
            if (!especialidadeRepository.existsByNome(nome)) {
                especialidadeRepository.save(Especialidade.builder().nome(nome).build());
            }
        }
        log.info("Especialidades carregadas: {}", ESPECIALIDADES.size());

        carregarCategoriasLancamento();
        carregarTabelaTuss();
        carregarModelosProntuario();
    }

    private void carregarCategoriasLancamento() {
        if (categoriaLancamentoRepository.count() > 0) {
            return;
        }

        // Categorias de ENTRADA
        categoriaLancamentoRepository.save(CategoriaLancamento.builder()
            .nome("Atendimento Particular").tipo(CategoriaLancamento.Tipo.ENTRADA).cor("#22c55e").build());
        categoriaLancamentoRepository.save(CategoriaLancamento.builder()
            .nome("Recebimento Plano").tipo(CategoriaLancamento.Tipo.ENTRADA).cor("#3b82f6").build());
        categoriaLancamentoRepository.save(CategoriaLancamento.builder()
            .nome("Outras Entradas").tipo(CategoriaLancamento.Tipo.ENTRADA).cor("#6366f1").build());

        // Categorias de SAIDA
        categoriaLancamentoRepository.save(CategoriaLancamento.builder()
            .nome("Folha de Pagamento").tipo(CategoriaLancamento.Tipo.SAIDA).cor("#ef4444").build());
        categoriaLancamentoRepository.save(CategoriaLancamento.builder()
            .nome("Aluguel").tipo(CategoriaLancamento.Tipo.SAIDA).cor("#f97316").build());
        categoriaLancamentoRepository.save(CategoriaLancamento.builder()
            .nome("Material").tipo(CategoriaLancamento.Tipo.SAIDA).cor("#eab308").build());
        categoriaLancamentoRepository.save(CategoriaLancamento.builder()
            .nome("Outras Saidas").tipo(CategoriaLancamento.Tipo.SAIDA).cor("#94a3b8").build());

        log.info("Categorias de lancamento carregadas: 7");
    }

    private void carregarTabelaTuss() {
        if (planoRepository.count() > 0) {
            return;
        }

        // Procedimentos TUSS base usados na clinica
        // formato: {codigoTuss, descricao, requerAutorizacao}
        List<Object[]> procedimentosBase = List.of(
            new Object[]{"50000470", "Sessao de fisioterapia", false},
            new Object[]{"50000489", "Sessao de pilates", false},
            new Object[]{"50000497", "Sessao de hidroterapia", true},
            new Object[]{"50000500", "Sessao de hidroginastica", false},
            new Object[]{"50000519", "Sessao de estimulacao motora aquatica", true},
            new Object[]{"50000527", "Sessao de musculacao terapeutica", false},
            new Object[]{"50000241", "Avaliacao fisioterapeutica", false},
            new Object[]{"50000250", "Reavaliacao fisioterapeutica", false},
            new Object[]{"20104014", "Consulta em nutricao", false},
            new Object[]{"20104022", "Consulta em psicopedagogia", false}
        );

        // Particular — valores cheios
        PlanoSaude particular = criarPlanoComProcedimentos(
            "Particular", null, PlanoSaude.Tipo.AUTOGESTAO, 1, 0,
            procedimentosBase,
            new String[]{"85.00", "100.00", "120.00", "90.00", "110.00", "80.00", "150.00", "100.00", "130.00", "120.00"}
        );

        // Unimed
        criarPlanoComProcedimentos(
            "Unimed", "302147", PlanoSaude.Tipo.COOPERATIVA, 15, 30,
            procedimentosBase,
            new String[]{"45.00", "55.00", "65.00", "50.00", "60.00", "42.00", "80.00", "55.00", "70.00", "65.00"}
        );

        // Nova Saude
        criarPlanoComProcedimentos(
            "Nova Saude", null, PlanoSaude.Tipo.SEGURADORA, 10, 45,
            procedimentosBase,
            new String[]{"40.00", "50.00", "60.00", "45.00", "55.00", "38.00", "75.00", "50.00", "65.00", "60.00"}
        );

        // Petrobras
        criarPlanoComProcedimentos(
            "Petrobras", null, PlanoSaude.Tipo.AUTOGESTAO, 20, 30,
            procedimentosBase,
            new String[]{"50.00", "60.00", "70.00", "55.00", "65.00", "48.00", "90.00", "60.00", "75.00", "70.00"}
        );

        // ArcelorMittal
        criarPlanoComProcedimentos(
            "ArcelorMittal", null, PlanoSaude.Tipo.AUTOGESTAO, 15, 45,
            procedimentosBase,
            new String[]{"48.00", "58.00", "68.00", "52.00", "62.00", "45.00", "85.00", "58.00", "72.00", "68.00"}
        );

        // Funssest Meridional
        criarPlanoComProcedimentos(
            "Funssest Meridional", null, PlanoSaude.Tipo.AUTOGESTAO, 10, 60,
            procedimentosBase,
            new String[]{"42.00", "52.00", "62.00", "47.00", "57.00", "40.00", "78.00", "52.00", "68.00", "62.00"}
        );

        // Bluzz
        criarPlanoComProcedimentos(
            "Bluzz", null, PlanoSaude.Tipo.SEGURADORA, 15, 30,
            procedimentosBase,
            new String[]{"43.00", "53.00", "63.00", "48.00", "58.00", "41.00", "76.00", "53.00", "66.00", "63.00"}
        );

        log.info("Planos carregados: Particular + 6 convenios, cada um com {} procedimentos", procedimentosBase.size());
    }

    private PlanoSaude criarPlanoComProcedimentos(
            String nome, String codigoAns, PlanoSaude.Tipo tipo,
            int prazoFaturamento, int prazoPagamento,
            List<Object[]> procedimentosBase, String[] valores) {

        PlanoSaude plano = planoRepository.save(PlanoSaude.builder()
            .nome(nome)
            .codigoOperadoraAns(codigoAns)
            .tipo(tipo)
            .prazoFaturamentoDia(prazoFaturamento)
            .prazoPagamentoDias(prazoPagamento)
            .build());

        for (int i = 0; i < procedimentosBase.size(); i++) {
            Object[] proc = procedimentosBase.get(i);
            procedimentoRepository.save(TabelaProcedimento.builder()
                .plano(plano)
                .codigoTuss((String) proc[0])
                .descricao((String) proc[1])
                .valor(new BigDecimal(valores[i]))
                .requerAutorizacao((Boolean) proc[2])
                .build());
        }

        return plano;
    }

    private void carregarModelosProntuario() {
        if (prontuarioModeloRepository.count() > 0) {
            return;
        }

        criarModelo("Fisioterapia", "Prontuario de Fisioterapia", new Object[][]{
            {"diagnostico", "Diagnostico clinico", "TEXTO", true},
            {"queixa_principal", "Queixa principal", "TEXTAREA", true},
            {"objetivos", "Objetivos do tratamento", "TEXTAREA", true},
            {"condutas", "Condutas terapeuticas", "TEXTAREA", true},
            {"escala_dor", "Escala de dor (0-10)", "NUMERO", false},
            {"observacoes", "Observacoes", "TEXTAREA", false}
        });

        criarModelo("Pilates", "Prontuario de Pilates", new Object[][]{
            {"avaliacao_postural", "Avaliacao postural", "TEXTAREA", true},
            {"nivel", "Nivel do paciente", "SELECT", true, "Iniciante,Intermediario,Avancado"},
            {"objetivos", "Objetivos", "TEXTAREA", true},
            {"exercicios", "Exercicios prescritos", "TEXTAREA", false},
            {"restricoes", "Restricoes de movimento", "TEXTAREA", false},
            {"observacoes", "Observacoes", "TEXTAREA", false}
        });

        criarModelo("Hidroterapia", "Prontuario de Hidroterapia", new Object[][]{
            {"diagnostico", "Diagnostico clinico", "TEXTO", true},
            {"objetivos_aquaticos", "Objetivos terapeuticos aquaticos", "TEXTAREA", true},
            {"temperatura_agua", "Temperatura da agua (C)", "NUMERO", false},
            {"condutas", "Condutas aquaticas", "TEXTAREA", true},
            {"restricoes", "Restricoes", "TEXTAREA", false},
            {"observacoes", "Observacoes", "TEXTAREA", false}
        });

        criarModelo("Nutricao", "Prontuario de Nutricao", new Object[][]{
            {"peso", "Peso (kg)", "NUMERO", true},
            {"altura", "Altura (cm)", "NUMERO", true},
            {"imc", "IMC", "NUMERO", false},
            {"circunferencias", "Circunferencias (cm)", "TEXTAREA", false},
            {"plano_alimentar", "Plano alimentar", "TEXTAREA", true},
            {"alergias", "Alergias alimentares", "TEXTAREA", false},
            {"observacoes", "Observacoes", "TEXTAREA", false}
        });

        criarModelo("Psicopedagogia", "Prontuario de Psicopedagogia", new Object[][]{
            {"queixa", "Queixa principal", "TEXTAREA", true},
            {"historico_escolar", "Historico escolar", "TEXTAREA", true},
            {"avaliacao_cognitiva", "Avaliacao cognitiva", "TEXTAREA", true},
            {"plano_intervencao", "Plano de intervencao", "TEXTAREA", true},
            {"observacoes", "Observacoes", "TEXTAREA", false}
        });

        log.info("Modelos de prontuario carregados: 5 especialidades");
    }

    private void criarModelo(String nomeEspecialidade, String nomeModelo, Object[][] campos) {
        especialidadeRepository.findAll().stream()
            .filter(e -> e.getNome().equals(nomeEspecialidade))
            .findFirst()
            .ifPresent(esp -> {
                ProntuarioModelo modelo = ProntuarioModelo.builder()
                    .nome(nomeModelo)
                    .especialidade(esp)
                    .build();

                for (int i = 0; i < campos.length; i++) {
                    Object[] c = campos[i];
                    CampoModelo campo = CampoModelo.builder()
                        .modelo(modelo)
                        .nome((String) c[0])
                        .label((String) c[1])
                        .tipo(CampoModelo.TipoCampo.valueOf((String) c[2]))
                        .obrigatorio((Boolean) c[3])
                        .ordem(i + 1)
                        .opcoes(c.length > 4 ? (String) c[4] : null)
                        .build();
                    modelo.getCampos().add(campo);
                }

                prontuarioModeloRepository.save(modelo);
            });
    }
}
