package com.agriconnect.feedback;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    @EntityGraph(attributePaths = {"farmer.user", "farmer.village", "visit"})
    Page<Feedback> findByFarmerConsultantIdOrderByIdDesc(Long consultantId, Pageable pageable);

    @EntityGraph(attributePaths = {"farmer.user", "farmer.village", "visit"})
    Page<Feedback> findByFarmerUserIdOrderByIdDesc(Long userId, Pageable pageable);
}
