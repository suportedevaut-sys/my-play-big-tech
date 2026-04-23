package com.clinicakarine.rh.model;

import com.clinicakarine.terapeutas.model.Terapeuta;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "colaboradores")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Colaborador {

    public enum TipoContrato {
        PJ, CLT, AUTONOMO
    }

    public enum DataPagamento {
        ULTIMO_DIA_UTIL, DIA_5, DIA_7, DIA_15
    }

    public enum Status {
        ATIVO, INATIVO, FERIAS, AFASTADO
    }

    public enum Setor {
        TERAPIA, RECEPCAO, ADMINISTRATIVO, FINANCEIRO, SERVICOS_GERAIS, OUTROS
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "terapeuta_id", unique = true)
    private Terapeuta terapeuta;

    private String nome;

    private String cpf;

    private String cargo;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Setor setor = Setor.TERAPIA;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private TipoContrato tipoContrato = TipoContrato.AUTONOMO;

    @Column(precision = 10, scale = 2)
    private BigDecimal valorPorSessao;

    @Column(precision = 10, scale = 2)
    private BigDecimal salarioFixo;

    private Integer cargaHorariaSemanal;

    @Column(nullable = false)
    private LocalDate dataAdmissao;

    private LocalDate dataDemissao;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private DataPagamento dataPagamento = DataPagamento.ULTIMO_DIA_UTIL;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.ATIVO;

    @Column(columnDefinition = "TEXT")
    private String observacoes;

    @OneToOne(mappedBy = "colaborador", cascade = CascadeType.ALL, orphanRemoval = true)
    private DadosBancarios dadosBancarios;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
