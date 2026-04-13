package com.clinicakarine.tiss.model;

import com.clinicakarine.core.model.User;
import com.clinicakarine.planos.model.PlanoSaude;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "lotes_tiss")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class LoteTISS {

    public enum Status {
        ABERTO, ENVIADO, PROCESSADO
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plano_id", nullable = false)
    private PlanoSaude plano;

    @Column(nullable = false, length = 7)
    private String competencia;

    @Column(nullable = false, length = 30, unique = true)
    private String numeroLote;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.ABERTO;

    private LocalDate dataEnvio;

    @Column(columnDefinition = "TEXT")
    private String xmlGerado;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id")
    private User createdBy;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "lote", cascade = CascadeType.ALL)
    @Builder.Default
    private List<GuiaTISS> guias = new ArrayList<>();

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
