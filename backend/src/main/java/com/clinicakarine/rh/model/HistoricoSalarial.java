package com.clinicakarine.rh.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "historico_salarial")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class HistoricoSalarial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "colaborador_id", nullable = false)
    private Colaborador colaborador;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorAnterior;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorNovo;

    @Column(nullable = false)
    private LocalDateTime dataAlteracao;

    @Column(length = 500)
    private String motivo;

    @PrePersist
    protected void onCreate() {
        if (dataAlteracao == null) {
            dataAlteracao = LocalDateTime.now();
        }
    }
}
