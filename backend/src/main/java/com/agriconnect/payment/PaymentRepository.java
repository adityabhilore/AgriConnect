package com.agriconnect.payment;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByFarmerIdOrderByPaidOnDescIdDesc(Long farmerId);

    Optional<Payment> findByIdAndFarmerId(Long id, Long farmerId);

    /** The same payment, saved in the last ten minutes: sent again because the answer got lost on a bad connection. */
    @Query(nativeQuery = true, value = """
            select exists (select 1 from payments
                           where farmer_id = :farmerId and amount = :amount and paid_on = :paidOn and method = :method
                             and reference is not distinct from cast(:reference as varchar)
                             and note is not distinct from cast(:note as varchar)
                             and voided_at is null and created_at > now() - interval '10 minutes')
            """)
    boolean justSaved(Long farmerId, BigDecimal amount, LocalDate paidOn, String method, String reference, String note);
}
