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

    @Query("select v.farmer.id from Visit v where v.id = :id and v.farmer.consultantId = :consultantId")
    Optional<Long> farmerOf(Long id, Long consultantId);

    /** The same visit, saved in the last ten minutes: sent again because the answer got lost on a bad connection. */
    @Query(nativeQuery = true, value = """
            select exists (select 1 from visits v
                           where v.farmer_id = :farmerId and v.plot_id is not distinct from cast(:plotId as bigint)
                             and v.visit_date = :visitDate and v.farm_condition = :condition
                             and v.crop_stage is not distinct from cast(:stage as varchar)
                             and v.problems is not distinct from cast(:problems as varchar)
                             and v.observations is not distinct from cast(:observations as varchar)
                             and (select count(*) from sprays s where s.visit_id = v.id) = :sprays
                             and v.created_at > now() - interval '10 minutes')
            """)
    boolean justSaved(Long farmerId, Long plotId, LocalDate visitDate, String condition, String stage, String problems,
            String observations, int sprays);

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
