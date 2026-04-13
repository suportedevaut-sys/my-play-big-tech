package com.clinicakarine.tiss.model;

import com.clinicakarine.planos.model.PlanoSaude;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "faturamentos_plano", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"plano_id", "competencia"})
})
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class FaturamentoPlano {

    public enum Status {
        ENVIADO, PAGO_TOTAL, PAGO_PARCIAL, ATRASADO, INADIMPLENTE
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plano_id", nullable = false)
    private PlanoSaude plano;

    @Column(nullable = false, length = 7)
    private String competencia;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal totalFaturado = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal totalPago = BigDecimal.ZERO;

    @Column(nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal totalGlosado = BigDecimal.ZERO;

    private LocalDate dataEnvio;

    private LocalDate dataVencimento;

    private LocalDate dataPagamento;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.ENVIADO;

    @Version
    private Long version;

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
