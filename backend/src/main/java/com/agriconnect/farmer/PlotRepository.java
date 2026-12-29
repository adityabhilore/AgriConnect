package com.agriconnect.farmer;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PlotRepository extends JpaRepository<Plot, Long> {

    Optional<Plot> findByIdAndFarmerIdAndActiveTrue(Long id, Long farmerId);

    @EntityGraph(attributePaths = "crop")
    List<Plot> findByFarmerIdInAndActiveTrueOrderById(Collection<Long> farmerIds);

    List<Plot> findByFarmerIdAndCropIdAndActiveTrue(Long farmerId, Long cropId);
}
