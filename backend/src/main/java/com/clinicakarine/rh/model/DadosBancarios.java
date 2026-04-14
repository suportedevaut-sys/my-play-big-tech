package com.clinicakarine.rh.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "rh_dados_bancarios")
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class DadosBancarios {

    public enum TipoConta {
        CORRENTE, POUPANCA
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "colaborador_id", nullable = false, unique = true)
    private Colaborador colaborador;

    @Column(length = 100)
    private String banco;

    @Column(length = 20)
    private String agencia;

    @Column(length = 30)
    private String conta;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private TipoConta tipoConta = TipoConta.CORRENTE;

    @Column(length = 100)
    private String pix;
}
