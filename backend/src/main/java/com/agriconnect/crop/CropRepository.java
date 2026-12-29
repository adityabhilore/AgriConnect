package com.agriconnect.crop;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CropRepository extends JpaRepository<Crop, Long> {

    Optional<Crop> findByIdAndConsultantId(Long id, Long consultantId);

    List<Crop> findByConsultantIdOrderByName(Long consultantId);

    boolean existsByConsultantIdAndNameIgnoreCase(Long consultantId, String name);
}
