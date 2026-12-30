package com.agriconnect.visit;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface SprayRepository extends JpaRepository<Spray, Long> {

    @EntityGraph(attributePaths = "visit.plot.crop")
    @Query("""
            select s from Spray s where s.visit.farmer.id = :farmerId
            order by s.sprayDate, s.visit.visitDate, s.visit.id, s.position
            """)
    List<Spray> ofFarmer(Long farmerId);

    @Query("select s from Spray s where s.id = :id and s.visit.farmer.user.id = :userId and s.stoppedByVisitId is null")
    Optional<Spray> findShownTo(Long userId, Long id);

    Optional<Spray> findByIdAndVisitFarmerConsultantId(Long id, Long consultantId);

    List<Spray> findByStoppedByVisitId(Long visitId);

    List<Spray> findByIdInAndVisitFarmerId(Collection<Long> ids, Long farmerId);
}
