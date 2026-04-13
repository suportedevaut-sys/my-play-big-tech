package com.clinicakarine.prontuarios.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "campo_modelos")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class CampoModelo {

    public enum TipoCampo {
        TEXTO, NUMERO, CHECKBOX, TEXTAREA, SELECT, DATA, FOTO
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "modelo_id", nullable = false)
    private ProntuarioModelo modelo;

    @Column(nullable = false, length = 100)
    private String nome;

    @Column(nullable = false, length = 100)
    private String label;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TipoCampo tipo;

    @Builder.Default
    private boolean obrigatorio = false;

    @Column(nullable = false)
    @Builder.Default
    private int ordem = 0;

    @Column(length = 500)
    private String opcoes;
}
