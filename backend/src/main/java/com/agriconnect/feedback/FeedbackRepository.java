package com.agriconnect.feedback;

import java.time.Instant;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    @EntityGraph(attributePaths = {"farmer.user", "farmer.village", "visit"})
    @Query("""
            select f from Feedback f
            where f.farmer.consultantId = :consultantId and (:rating is null or f.rating = :rating)
            order by f.id desc
            """)
    Page<Feedback> search(Long consultantId, Integer rating, Pageable pageable);

    @EntityGraph(attributePaths = {"farmer.user", "farmer.village", "visit"})
    Page<Feedback> findByFarmerUserIdOrderByIdDesc(Long userId, Pageable pageable);

    Optional<Feedback> findFirstByFarmerUserIdAndCreatedAtAfterOrderByIdDesc(Long userId, Instant since);
}
