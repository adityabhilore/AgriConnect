package com.agriconnect.visit;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;
import com.agriconnect.farmer.FarmerRepository;
import com.agriconnect.visit.VisitDtos.SprayDto;

import lombok.RequiredArgsConstructor;

/** The day-wise list of everything a farmer was told to give, past and planned, oldest first. */
@Service
@Transactional
@RequiredArgsConstructor
public class SprayService {

    private final SprayRepository sprays;
    private final FarmerRepository farmers;
    private final VisitMapper mapper;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<SprayDto> list(Long consultantId, Long farmerId) {
        farmers.findByIdAndConsultantId(farmerId, consultantId).orElseThrow(() -> ApiException.notFound("Farmer"));
        return mapper.sprays(sprays.ofFarmer(farmerId));
    }

    @Transactional(readOnly = true)
    public List<SprayDto> listByUser(Long userId) {
        Long farmerId = farmers.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Farmer")).getId();
        return mapper.sprays(sprays.ofFarmer(farmerId).stream().filter(s -> s.getStoppedByVisitId() == null).toList());
    }

    /**
     * The farmer says whether a spray was given.
     *
     * @param on the day it was marked, empty for today. The clock of a phone can be wrong, so the day is never
     *           before that of the spray and never in the future.
     */
    public SprayDto mark(Long userId, Long sprayId, boolean done, LocalDate on) {
        Spray spray = sprays.findShownTo(userId, sprayId).orElseThrow(() -> ApiException.notFound("Spray"));
        LocalDate today = LocalDate.now(clock);
        if (done && spray.getSprayDate().isAfter(today)) {
            throw ApiException.badRequest("This spray is for a later day");
        }
        if (!done) {
            spray.setDoneOn(null);
        } else if (spray.getDoneOn() == null) {
            LocalDate day = on == null || on.isAfter(today) ? today : on;
            spray.setDoneOn(day.isBefore(spray.getSprayDate()) ? spray.getSprayDate() : day);
        }
        return mapper.sprays(List.of(spray)).getFirst();
    }
}
