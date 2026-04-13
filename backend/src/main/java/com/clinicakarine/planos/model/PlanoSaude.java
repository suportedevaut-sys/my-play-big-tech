package com.clinicakarine.planos.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "planos_saude")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class PlanoSaude {

    public enum Tipo {
        COOPERATIVA, SEGURADORA, AUTOGESTAO, FILANTROPIA
    }

    public enum StatusContrato {
        ATIVO, SUSPENSO, ENCERRADO
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String nome;

    @Column(length = 20)
    private String codigoOperadoraAns;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Tipo tipo = Tipo.COOPERATIVA;

    @Column(nullable = false)
    private Integer prazoFaturamentoDia;

    @Column(nullable = false)
    private Integer prazoPagamentoDias;

    private String portalUrl;

    @Column(length = 200)
    private String contatoNome;

    @Column(length = 20)
    private String contatoTelefone;

    private String contatoEmail;

    private LocalDate dataInicioContrato;

    private LocalDate dataFimContrato;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private StatusContrato statusContrato = StatusContrato.ATIVO;

    @Builder.Default
    private boolean ativo = true;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "plano", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<TabelaProcedimento> procedimentos = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    @Override
    public String toString() {
        return nome;
    }
}
