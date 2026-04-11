package com.clinicakarine.financeiro.repository;

import com.clinicakarine.financeiro.model.CategoriaLancamento;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CategoriaLancamentoRepository extends JpaRepository<CategoriaLancamento, Long> {

    List<CategoriaLancamento> findByTipo(CategoriaLancamento.Tipo tipo);

    List<CategoriaLancamento> findByAtivoTrue();

    Optional<CategoriaLancamento> findByNomeAndTipo(String nome, CategoriaLancamento.Tipo tipo);
}
