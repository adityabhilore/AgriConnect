package com.agriconnect.farmer;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.agriconnect.common.SensibleDate;
import com.agriconnect.payment.AccountDtos.PaymentRequest;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public final class FarmerDtos {

    private static final String MOBILE = "[6-9]\\d{9}";
    private static final String MOBILE_MESSAGE = "must be a 10-digit mobile number";

    private FarmerDtos() {
    }

    /** @param password     first password, given to the farmer by the consultant
     *  @param firstPayment what the farmer paid while registering, if anything */
    public record CreateFarmerRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotNull @Pattern(regexp = MOBILE, message = MOBILE_MESSAGE) String mobile,
            @NotBlank String password,
            @NotNull Long villageId,
            @Size(max = 300) String address,
            @NotNull @Min(1) @Max(365) Integer visitIntervalDays,
            @SensibleDate LocalDate firstVisitDate,
            @NotNull @Size(max = 50) List<@Valid @NotNull AddPlotRequest> plots,
            @Valid PaymentRequest firstPayment) {
    }

    public record MobilesRequest(@NotNull @Size(max = 5000) List<@NotNull String> mobiles) {
    }

    public record UpdateFarmerRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotNull @Pattern(regexp = MOBILE, message = MOBILE_MESSAGE) String mobile,
            @NotNull Long villageId,
            @Size(max = 300) String address,
            @NotNull @Min(1) @Max(365) Integer visitIntervalDays,
            @NotNull @SensibleDate LocalDate nextVisitDate,
            LocalTime nextVisitFrom,
            LocalTime nextVisitTo,
            @NotNull Boolean active) {
    }

    /** @param feePerAcre leave empty to use the crop's current fee
     *  @param startDate  first day of the yearly agreement; today when empty
     *  @param plotNumber the next free number for this crop when empty
     *  @param cycleStart pruning or planting date, day 0 of the season */
    public record AddPlotRequest(
            @NotNull Long cropId,
            @Size(max = 100) String name,
            @NotNull @Positive @Digits(integer = 5, fraction = 3) BigDecimal areaAcres,
            @PositiveOrZero @Digits(integer = 7, fraction = 2) BigDecimal feePerAcre,
            @SensibleDate LocalDate startDate,
            @Size(max = 100) String variety,
            @Min(1) @Max(99) Integer plotNumber,
            LocalDate cycleStart) {
    }

    /** Corrects a plot and its current agreement. */
    public record UpdatePlotRequest(
            @Size(max = 100) String name,
            @NotNull @Positive @Digits(integer = 5, fraction = 3) BigDecimal areaAcres,
            @NotNull @PositiveOrZero @Digits(integer = 7, fraction = 2) BigDecimal feePerAcre,
            @Size(max = 100) String variety,
            @NotNull @Min(1) @Max(99) Integer plotNumber,
            LocalDate cycleStart) {
    }

    /** @param startDate the day after the last agreement ends when empty */
    public record RenewRequest(
            @PositiveOrZero @Digits(integer = 7, fraction = 2) BigDecimal feePerAcre,
            @SensibleDate LocalDate startDate) {
    }

    public record ResetPasswordRequest(@NotBlank String password) {
    }

    /** @param label "Onion", or "Grapes 1" when the farmer has several plots of that crop */
    public record PlotDto(Long id, Long cropId, String cropName, String label, int plotNumber, String variety,
            String name, LocalDate cycleStart, BigDecimal areaAcres,
            BigDecimal feePerAcre, BigDecimal totalFee, LocalDate feeStartDate, LocalDate feeEndDate) {
    }

    public record FarmerSummary(Long id, String fullName, String mobile, Long villageId, String villageName,
            List<String> crops, BigDecimal totalAcres, LocalDate nextVisitDate, Balance balance, boolean active) {
    }

    public record FarmerDetail(Long id, String fullName, String mobile, Long villageId, String villageName,
            String taluka, String district, String address, int visitIntervalDays, LocalDate nextVisitDate,
            LocalTime nextVisitFrom, LocalTime nextVisitTo, boolean active, List<PlotDto> plots, Balance balance) {
    }
}
