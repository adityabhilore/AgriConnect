package com.agriconnect.farmer;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface FeeAgreementRepository extends JpaRepository<FeeAgreement, Long> {

    List<FeeAgreement> findByFarmerIdOrderByStartDateDescIdDesc(Long farmerId);

    Optional<FeeAgreement> findFirstByPlotIdAndCancelledFalseOrderByStartDateDesc(Long plotId);
}
