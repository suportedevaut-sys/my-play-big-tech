package com.clinicakarine.payroll.model;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.core.model.User;
import com.clinicakarine.rh.model.Colaborador;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "folhas_pagamento", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"colaborador_id", "competencia"})
})
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class FolhaPagamento {

    public enum Status {
        CALCULADA, CONFERIDA, PAGA
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "colaborador_id", nullable = false)
    private Colaborador colaborador;

    @Column(nullable = false, length = 7)
    private String competencia;

    @Column(nullable = false)
    @Builder.Default
    private Integer totalAtendimentos = 0;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorPorSessao;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorBruto;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal totalAdiantamentos = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal descontoInss = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal descontoIrrf = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal outrosDescontos = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorLiquido;

    @Column(nullable = false)
    private LocalDate dataPagamento;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.CALCULADA;

    @ManyToMany
    @JoinTable(
        name = "folha_atendimentos",
        joinColumns = @JoinColumn(name = "folha_id"),
        inverseJoinColumns = @JoinColumn(name = "atendimento_id")
    )
    @Builder.Default
    private Set<Atendimento> atendimentos = new HashSet<>();

    private LocalDateTime calculadoEm;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "conferido_por_id")
    private User conferidoPor;

    private LocalDateTime pagoEm;

    @PrePersist
    @PreUpdate
    protected void onSave() {
        calculadoEm = LocalDateTime.now();
    }
}
