package com.agriconnect.visit;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.agriconnect.farmer.Farmer;
import com.agriconnect.farmer.Plot;
import com.agriconnect.farmer.PlotLabels;
import com.agriconnect.farmer.PlotSeason;
import com.agriconnect.visit.VisitDtos.SprayDto;
import com.agriconnect.visit.VisitDtos.SprayProductDto;
import com.agriconnect.visit.VisitDtos.VisitDto;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
class VisitMapper {

    private final PlotLabels labels;

    /** @param forFarmer leaves out sprays that were called off */
    List<VisitDto> visits(List<Visit> visits, boolean forFarmer) {
        Map<Long, String> label = labels.of(visits.stream().map(Visit::getPlot).toList());
        return visits.stream().map(v -> visit(v, label, forFarmer)).toList();
    }

    VisitDto visit(Visit visit, boolean forFarmer) {
        return visits(List.of(visit), forFarmer).getFirst();
    }

    List<SprayDto> sprays(List<Spray> sprays) {
        Map<Long, String> label = labels.of(sprays.stream().map(s -> s.getVisit().getPlot()).toList());
        return sprays.stream().map(s -> spray(s, label)).toList();
    }

    private static VisitDto visit(Visit v, Map<Long, String> label, boolean forFarmer) {
        Farmer f = v.getFarmer();
        Plot p = v.getPlot();
        return new VisitDto(v.getId(), f.getId(), f.getUser().getFullName(), f.getVillage().getName(),
                p == null ? null : p.getId(), p == null ? null : label.get(p.getId()),
                p == null ? null : p.getVariety(), p == null ? null : p.getName(),
                p == null ? null : p.getCrop().getName(), v.getVisitDate(), v.getCycleStart(),
                PlotSeason.day(v.getCycleStart(), v.getVisitDate()), v.getCropStage(), v.getFarmCondition(),
                v.getProblems(), v.getObservations(), v.getNextVisitDate(), v.getNextVisitFrom(), v.getNextVisitTo(),
                v.getSprays().stream()
                        .filter(s -> !forFarmer || s.getStoppedByVisitId() == null)
                        .map(s -> spray(s, label))
                        .toList());
    }

    private static SprayDto spray(Spray s, Map<Long, String> label) {
        Visit v = s.getVisit();
        Plot p = v.getPlot();
        return new SprayDto(s.getId(), v.getId(), v.getVisitDate(), p == null ? null : p.getId(),
                p == null ? null : label.get(p.getId()), p == null ? null : p.getVariety(),
                p == null ? null : p.getName(), s.getSprayDate(),
                PlotSeason.day(v.getCycleStart(), s.getSprayDate()), s.getWaterLitres(), s.getDoseLitres(),
                s.getApplicationMethod(), s.getInstructions(), s.getDoneOn(), s.getStoppedByVisitId(),
                s.getProducts().stream()
                        .map(r -> new SprayProductDto(r.getId(), r.getProduct().getId(), r.getProductName(),
                                r.getProductType(), r.getDose(), r.getUnit(), total(s, r)))
                        .toList());
    }

    private static BigDecimal total(Spray spray, SprayProduct item) {
        if (spray.getWaterLitres() == null || item.getUnit().isStrength()) {
            return item.getDose();
        }
        return item.getDose().multiply(spray.getWaterLitres()).divide(spray.getDoseLitres(), 3, RoundingMode.HALF_UP);
    }
}
