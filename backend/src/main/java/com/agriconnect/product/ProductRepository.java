package com.agriconnect.product;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProductRepository extends JpaRepository<Product, Long> {

    Optional<Product> findByIdAndConsultantId(Long id, Long consultantId);

    Optional<Product> findByConsultantIdAndNameIgnoreCase(Long consultantId, String name);

    List<Product> findByConsultantIdOrderByName(Long consultantId);

    @Query("select distinct p.type from Product p where p.consultantId = :consultantId")
    List<String> typesOf(Long consultantId);
}
