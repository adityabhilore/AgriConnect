package com.agriconnect.visit;

import java.time.LocalDate;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface VisitRepository extends JpaRepository<Visit, Long> {

    Optional<Visit> findByIdAndFarmerConsultantId(Long id, Long consultantId);

    Optional<Visit> findByIdAndFarmerUserId(Long id, Long userId);

    @EntityGraph(attributePaths = {"farmer.user", "farmer.village", "plot.crop"})
    @Query("""
            select v from Visit v
            where v.farmer.consultantId = :consultantId
              and (:farmerId is null or v.farmer.id = :farmerId)
              and (:villageId is null or v.farmer.village.id = :villageId)
              and v.visitDate between :from and :to
            order by v.visitDate desc, v.id desc
            """)
    Page<Visit> search(Long consultantId, Long farmerId, Long villageId, LocalDate from, LocalDate to,
            Pageable pageable);

    @EntityGraph(attributePaths = {"farmer.user", "farmer.village", "plot.crop"})
    @Query("select v from Visit v where v.farmer.user.id = :userId order by v.visitDate desc, v.id desc")
    Page<Visit> findByUser(Long userId, Pageable pageable);

    boolean existsByPlotIdAndVisitDateGreaterThan(Long plotId, LocalDate date);

    /** The visit that plans the earliest date and time, among those of the farmer's latest day of visits. */
    @Query("""
            select v from Visit v
            where v.farmer.id = :farmerId
              and v.visitDate = (select max(l.visitDate) from Visit l where l.farmer.id = :farmerId)
            order by v.nextVisitDate, v.nextVisitFrom nulls last, v.id desc
            limit 1
            """)
    Optional<Visit> latestPlan(Long farmerId);
}
