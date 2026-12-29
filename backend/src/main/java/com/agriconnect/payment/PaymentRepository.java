package com.agriconnect.payment;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByFarmerIdOrderByPaidOnDescIdDesc(Long farmerId);

    Optional<Payment> findByIdAndFarmerId(Long id, Long farmerId);
}
