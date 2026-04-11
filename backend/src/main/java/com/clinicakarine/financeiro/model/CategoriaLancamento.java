package com.clinicakarine.financeiro.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "categorias_lancamento")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class CategoriaLancamento {

    public enum Tipo {
        ENTRADA, SAIDA
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String nome;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Tipo tipo;

    @Column(length = 7)
    @Builder.Default
    private String cor = "#6366f1";

    @Builder.Default
    private boolean ativo = true;

    @Override
    public String toString() {
        return nome + " (" + tipo + ")";
    }
}
