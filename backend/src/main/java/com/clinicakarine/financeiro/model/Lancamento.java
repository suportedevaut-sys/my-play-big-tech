package com.clinicakarine.financeiro.model;

import com.clinicakarine.core.model.User;
import com.clinicakarine.pacientes.model.Paciente;
import com.clinicakarine.planos.model.PlanoSaude;
import com.clinicakarine.terapeutas.model.Terapeuta;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "lancamentos")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Lancamento {

    public enum Tipo {
        ENTRADA, SAIDA
    }

    public enum FormaPagamento {
        DINHEIRO, PIX, CARTAO_CREDITO, CARTAO_DEBITO, PLANO, TRANSFERENCIA
    }

    public enum Status {
        PENDENTE, PAGO, ATRASADO, CANCELADO
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Tipo tipo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "categoria_id", nullable = false)
    private CategoriaLancamento categoria;

    @Column(nullable = false, length = 300)
    private String descricao;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valor;

    @Column(nullable = false)
    private LocalDate dataVencimento;

    private LocalDate dataPagamento;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plano_saude_id")
    private PlanoSaude planoSaude;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "terapeuta_id")
    private Terapeuta terapeuta;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id")
    private Paciente paciente;

    @Enumerated(EnumType.STRING)
    private FormaPagamento formaPagamento;

    private String comprovante;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private Status status = Status.PENDENTE;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id")
    private User createdBy;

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
