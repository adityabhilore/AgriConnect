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

    /** The farmer says whether a spray was given. */
    public SprayDto mark(Long userId, Long sprayId, boolean done) {
        Spray spray = sprays.findShownTo(userId, sprayId).orElseThrow(() -> ApiException.notFound("Spray"));
        LocalDate today = LocalDate.now(clock);
        if (done && spray.getSprayDate().isAfter(today)) {
            throw ApiException.badRequest("This spray is for a later day");
        }
        if (!done) {
            spray.setDoneOn(null);
        } else if (spray.getDoneOn() == null) {
            spray.setDoneOn(today);
        }
        return mapper.sprays(List.of(spray)).getFirst();
    }
}
