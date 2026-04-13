package com.clinicakarine.prontuarios.model;

import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.terapeutas.model.Especialidade;
import com.clinicakarine.terapeutas.model.Terapeuta;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "prontuarios")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Prontuario {

    public enum Status {
        ABERTO, ALTA, ENCERRADO
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id", nullable = false)
    private Paciente paciente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "terapeuta_id", nullable = false)
    private Terapeuta terapeuta;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "especialidade_id", nullable = false)
    private Especialidade especialidade;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "modelo_id")
    private ProntuarioModelo modelo;

    @Column(columnDefinition = "TEXT")
    private String avaliacaoInicial;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.ABERTO;

    @OneToMany(mappedBy = "prontuario", cascade = CascadeType.ALL)
    @OrderBy("dataRegistro DESC")
    @Builder.Default
    private List<Evolucao> evolucoes = new ArrayList<>();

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
