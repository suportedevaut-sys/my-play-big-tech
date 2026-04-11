package com.clinicakarine.terapeutas.model;

import com.clinicakarine.core.model.User;
import jakarta.persistence.*;
import jakarta.validation.constraints.Pattern;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "terapeutas")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class Terapeuta {

    public enum TipoContrato {
        PJ, CLT, AUTONOMO
    }

    public enum DataPagamento {
        ULTIMO_DIA_UTIL, DIA_5, DIA_7, DIA_15
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false, length = 200)
    private String nome;

    @Column(unique = true, nullable = false, length = 11)
    @Pattern(regexp = "\\d{11}", message = "CPF deve conter exatamente 11 dígitos numéricos")
    private String cpf;

    @Column(length = 30)
    private String registroConselho;

    @Column(length = 20)
    private String telefone;

    private String email;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private TipoContrato tipoContrato = TipoContrato.AUTONOMO;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal valorPorSessao;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private DataPagamento dataPagamento = DataPagamento.ULTIMO_DIA_UTIL;

    @Builder.Default
    private boolean ativo = true;

    @Column(updatable = false)
    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @OneToOne(mappedBy = "terapeuta", cascade = CascadeType.ALL, orphanRemoval = true)
    private DadosBancarios dadosBancarios;

    @ManyToMany
    @JoinTable(
        name = "terapeuta_especialidades",
        joinColumns = @JoinColumn(name = "terapeuta_id"),
        inverseJoinColumns = @JoinColumn(name = "especialidade_id")
    )
    @Builder.Default
    private Set<Especialidade> especialidades = new HashSet<>();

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
