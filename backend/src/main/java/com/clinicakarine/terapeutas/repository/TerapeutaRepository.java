package com.clinicakarine.terapeutas.repository;

import com.clinicakarine.terapeutas.model.Terapeuta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TerapeutaRepository extends JpaRepository<Terapeuta, Long> {

    Optional<Terapeuta> findByCpf(String cpf);

    Optional<Terapeuta> findByUserId(Long userId);

    List<Terapeuta> findByAtivoTrue();

    boolean existsByCpf(String cpf);

    @Query("SELECT DISTINCT t FROM Terapeuta t LEFT JOIN FETCH t.especialidades LEFT JOIN FETCH t.dadosBancarios")
    List<Terapeuta> findAllWithEspecialidades();

    @Query("SELECT t FROM Terapeuta t LEFT JOIN FETCH t.especialidades LEFT JOIN FETCH t.dadosBancarios WHERE t.id = :id")
    Optional<Terapeuta> findByIdWithEspecialidades(@Param("id") Long id);
}
