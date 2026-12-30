package com.agriconnect.payment;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.agriconnect.common.SensibleDate;
import com.agriconnect.farmer.Balance;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public final class AccountDtos {

    private AccountDtos() {
    }

    /** @param photo a picture of the receipt or UPI screen as base64 text, if there is one */
    public record PaymentRequest(
            @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal amount,
            @NotNull @SensibleDate LocalDate paidOn,
            @NotNull PaymentMethod method,
            @Size(max = 100) String reference,
            @Size(max = 300) String note,
            @Size(max = 4_500_000, message = "The photo is too large") String photo) {
    }

    public record VoidRequest(@NotBlank @Size(max = 300) String reason) {
    }

    public record AgreementDto(Long id, String cropName, BigDecimal areaAcres, BigDecimal feePerAcre,
            BigDecimal totalFee, LocalDate startDate, LocalDate endDate, boolean cancelled) {
    }

    public record PaymentDto(Long id, BigDecimal amount, LocalDate paidOn, PaymentMethod method, String reference,
            String note, boolean voided, String voidReason, boolean hasPhoto) {
    }

    public record AccountDto(Balance balance, List<AgreementDto> agreements, List<PaymentDto> payments) {
    }

    /** @param crops what grows on the farm now; empty when the land was removed but money is still open */
    public record AccountSummary(Long farmerId, String fullName, String mobile, String villageName,
            List<String> crops, BigDecimal acres, Balance balance) {
    }
}
