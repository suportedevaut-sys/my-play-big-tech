package com.clinicakarine.terapeutas.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "especialidades")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Especialidade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String nome;

    @Builder.Default
    private boolean ativo = true;

    @Override
    public String toString() {
        return nome;
    }
}
