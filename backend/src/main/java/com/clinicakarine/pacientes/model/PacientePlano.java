package com.clinicakarine.pacientes.model;

import com.clinicakarine.planos.model.PlanoSaude;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "paciente_planos", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"paciente_id", "plano_saude_id"})
})
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class PacientePlano {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paciente_id", nullable = false)
    private Paciente paciente;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plano_saude_id", nullable = false)
    private PlanoSaude planoSaude;

    @Column(nullable = false, length = 50)
    private String numeroCarteirinha;

    @Column(nullable = false)
    private LocalDate validadeCarteirinha;

    @Builder.Default
    private boolean planoPrincipal = true;

    public boolean isCarteirinhaValida() {
        return validadeCarteirinha != null && !validadeCarteirinha.isBefore(LocalDate.now());
    }
}
