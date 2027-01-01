package com.agriconnect.visit;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.agriconnect.common.SensibleDate;
import com.agriconnect.product.Unit;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public final class VisitDtos {

    private VisitDtos() {
    }

    /** @param plotId        empty when the visit covers the whole farm
     *  @param cycleStart    pruning or planting date; also becomes the plot's when this is its latest visit
     *  @param nextVisitDate empty when it is not known yet; a later day that is planned already stays
     *  @param nextVisitFrom the time is optional, and so is its end
     *  @param sprays        may be empty: a visit can be saved without any
     *  @param stopSprayIds  sprays from earlier visits to this plot that are called off */
    public record VisitRequest(
            @NotNull Long farmerId,
            Long plotId,
            @NotNull @SensibleDate LocalDate visitDate,
            LocalDate cycleStart,
            @Size(max = 100) String cropStage,
            @NotNull FarmCondition farmCondition,
            @Size(max = 4000) String problems,
            @Size(max = 4000) String observations,
            @SensibleDate LocalDate nextVisitDate,
            LocalTime nextVisitFrom,
            LocalTime nextVisitTo,
            @NotNull @Size(max = 100) List<@Valid @NotNull SprayRequest> sprays,
            @Size(max = 100) List<@NotNull Long> stopSprayIds) {
    }

    /** @param id          set when changing a spray that was saved before
     *  @param waterLitres all the water for the plot; empty when no water is used
     *  @param doseLitres  the water each dose is for; 200 when empty */
    public record SprayRequest(
            Long id,
            @NotNull @SensibleDate LocalDate date,
            @Positive @Digits(integer = 8, fraction = 2) BigDecimal waterLitres,
            @Positive @Digits(integer = 8, fraction = 2) BigDecimal doseLitres,
            ApplicationMethod applicationMethod,
            @Size(max = 2000) String instructions,
            @NotEmpty(message = "Add at least one product to this spray") @Size(max = 30)
            List<@Valid @NotNull SprayProductRequest> products) {
    }

    public record SprayProductRequest(
            @NotNull Long productId,
            @NotNull @Positive @Digits(integer = 7, fraction = 3) BigDecimal dose,
            @NotNull Unit unit) {
    }

    /** @param total the amount for all the water, e.g. 1500 when the dose is 500 per 200 litres and 600 are used.
     *              For ppm it is the dose itself: a strength does not grow with the water. */
    public record SprayProductDto(Long id, Long productId, String productName, String productType,
            BigDecimal dose, Unit unit, BigDecimal total) {
    }

    /** @param day day of the plot, the pruning or planting day is 1; empty when they are not counted */
    public record SprayDto(Long id, Long visitId, LocalDate visitDate, Long plotId, String plotLabel, String variety,
            String plotName, LocalDate date, Integer day, BigDecimal waterLitres, BigDecimal doseLitres,
            ApplicationMethod applicationMethod, String instructions, LocalDate doneOn, Long stoppedByVisitId,
            List<SprayProductDto> products) {
    }

    public record VisitDto(Long id, Long farmerId, String farmerName, String villageName, Long plotId,
            String plotLabel, String variety, String plotName, String cropName, LocalDate visitDate,
            LocalDate cycleStart, Integer day, String cropStage, FarmCondition farmCondition,
            String problems, String observations, LocalDate nextVisitDate, LocalTime nextVisitFrom,
            LocalTime nextVisitTo, List<SprayDto> sprays) {
    }
}
