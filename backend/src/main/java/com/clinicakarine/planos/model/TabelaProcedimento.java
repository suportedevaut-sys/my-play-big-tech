package com.clinicakarine.planos.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "tabela_procedimentos", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"plano_id", "codigo_tuss"})
})
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class TabelaProcedimento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plano_id", nullable = false)
    private PlanoSaude plano;

    @Column(nullable = false, length = 20)
    private String codigoTuss;

    @Column(nullable = false, length = 300)
    private String descricao;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valor;

    @Builder.Default
    private boolean requerAutorizacao = false;

    @Builder.Default
    private boolean ativo = true;

    @Override
    public String toString() {
        return codigoTuss + " — " + descricao;
    }
}
