package com.clinicakarine.pacientes.repository;

import com.clinicakarine.pacientes.model.Paciente;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PacienteRepository extends JpaRepository<Paciente, Long>, JpaSpecificationExecutor<Paciente> {

    Optional<Paciente> findByCpf(String cpf);

    List<Paciente> findByStatusFinanceiro(Paciente.StatusFinanceiro status);

    boolean existsByCpf(String cpf);

    @Query("SELECT DISTINCT p FROM Paciente p LEFT JOIN FETCH p.planos pp LEFT JOIN FETCH pp.planoSaude")
    List<Paciente> findAllWithPlanos();

    @Query("SELECT p FROM Paciente p LEFT JOIN FETCH p.planos pp LEFT JOIN FETCH pp.planoSaude WHERE p.id = :id")
    Optional<Paciente> findByIdWithPlanos(@Param("id") Long id);

    @Query("SELECT DISTINCT p FROM Paciente p LEFT JOIN FETCH p.planos pp LEFT JOIN FETCH pp.planoSaude WHERE LOWER(p.nome) LIKE LOWER(CONCAT('%', :nome, '%'))")
    List<Paciente> findByNomeContainingIgnoreCaseWithPlanos(@Param("nome") String nome);

    @Query("SELECT DISTINCT p FROM Paciente p LEFT JOIN FETCH p.planos pp LEFT JOIN FETCH pp.planoSaude WHERE LOWER(p.nome) LIKE LOWER(CONCAT('%', :termo, '%')) OR p.cpf LIKE CONCAT('%', :termo, '%')")
    List<Paciente> findByNomeOrCpfWithPlanos(@Param("termo") String termo);

    @Query(value = "SELECT * FROM pacientes WHERE regexp_replace(COALESCE(telefone, ''), '[^0-9]', '', 'g') LIKE CONCAT('%', :digitos)", nativeQuery = true)
    List<Paciente> findByTelefoneDigitos(@Param("digitos") String digitos);
}
