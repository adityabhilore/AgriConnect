package com.agriconnect.farmer;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import jakarta.persistence.LockModeType;

public interface FarmerRepository extends JpaRepository<Farmer, Long> {

    @EntityGraph(attributePaths = {"user", "village"})
    Optional<Farmer> findByIdAndConsultantId(Long id, Long consultantId);

    @EntityGraph(attributePaths = {"user", "village"})
    Optional<Farmer> findByUserId(Long userId);

    /** Makes changes to one farmer's account wait for each other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Farmer f where f.id = :id and f.consultantId = :consultantId")
    Optional<Farmer> lock(Long id, Long consultantId);

    @EntityGraph(attributePaths = {"user", "village"})
    @Query("""
            select f from Farmer f
            where f.consultantId = :consultantId
              and f.user.active = :active
              and (:villageId is null or f.village.id = :villageId)
              and (:cropId is null or exists (
                    select p.id from Plot p where p.farmer = f and p.active = true and p.crop.id = :cropId))
              and (lower(f.user.fullName) like :search escape '!' or f.user.mobile like :search escape '!')
            order by lower(f.user.fullName), f.id
            """)
    Page<Farmer> search(Long consultantId, boolean active, Long villageId, Long cropId, String search,
            Pageable pageable);
}
