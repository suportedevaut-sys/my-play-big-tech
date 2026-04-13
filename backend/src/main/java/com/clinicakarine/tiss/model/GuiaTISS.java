package com.clinicakarine.tiss.model;

import com.clinicakarine.atendimentos.model.Atendimento;
import com.clinicakarine.pacientes.model.PacientePlano;
import com.clinicakarine.planos.model.TabelaProcedimento;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "guias_tiss")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class GuiaTISS {

    public enum TipoGuia {
        CONSULTA, SP_SADT
    }

    public enum Status {
        PENDENTE, ENVIADA, PAGA, GLOSADA_TOTAL, GLOSADA_PARCIAL
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20, unique = true)
    private String numeroGuia;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private TipoGuia tipoGuia = TipoGuia.SP_SADT;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "atendimento_id", nullable = false)
    private Atendimento atendimento;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_plano_id", nullable = false)
    private PacientePlano pacientePlano;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "procedimento_id", nullable = false)
    private TabelaProcedimento procedimento;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorInformado;

    @Column(precision = 10, scale = 2)
    private BigDecimal valorPago;

    @Column(precision = 10, scale = 2)
    private BigDecimal valorGlosado;

    private String numeroAutorizacao;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lote_id")
    private LoteTISS lote;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.PENDENTE;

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
