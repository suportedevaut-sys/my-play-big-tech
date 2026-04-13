package com.clinicakarine.glosas.model;

import com.clinicakarine.tiss.model.GuiaTISS;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "glosas")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Glosa {

    public enum Status {
        PENDENTE, CONTESTADA, ACEITA, REVERTIDA
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guia_id", nullable = false)
    private GuiaTISS guia;

    @Column(nullable = false, length = 20)
    private String codigoGlosa;

    @Column(nullable = false, length = 500)
    private String motivo;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorGlosado;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.PENDENTE;

    @Column(columnDefinition = "TEXT")
    private String justificativaContestacao;

    private LocalDate dataContestacao;

    private LocalDate dataResolucao;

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
