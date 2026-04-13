package com.clinicakarine.alertas.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "alertas")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Alerta {

    public enum Tipo {
        FATURAMENTO_PROXIMO,
        FATURAMENTO_ATRASADO,
        GLOSA_PENDENTE,
        CARTEIRINHA_VENCENDO,
        PAGAMENTO_ATRASADO,
        PLANO_SUSPENSO
    }

    public enum Prioridade {
        BAIXA, MEDIA, ALTA, CRITICA
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Tipo tipo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Prioridade prioridade = Prioridade.MEDIA;

    @Column(nullable = false, length = 200)
    private String titulo;

    @Column(nullable = false, length = 500)
    private String mensagem;

    @Column(name = "entity_id")
    private Long entityId;

    @Builder.Default
    private boolean lida = false;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
