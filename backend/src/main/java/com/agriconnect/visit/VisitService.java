package com.agriconnect.visit;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;
import com.agriconnect.common.PageResponse;
import com.agriconnect.common.Text;
import com.agriconnect.farmer.Farmer;
import com.agriconnect.farmer.FarmerRepository;
import com.agriconnect.farmer.Plot;
import com.agriconnect.farmer.PlotRepository;
import com.agriconnect.farmer.PlotSeason;
import com.agriconnect.product.Product;
import com.agriconnect.product.ProductRepository;
import com.agriconnect.visit.VisitDtos.SprayDto;
import com.agriconnect.visit.VisitDtos.SprayProductRequest;
import com.agriconnect.visit.VisitDtos.SprayRequest;
import com.agriconnect.visit.VisitDtos.VisitDto;
import com.agriconnect.visit.VisitDtos.VisitRequest;

import lombok.RequiredArgsConstructor;

@Service
@Transactional
@RequiredArgsConstructor
public class VisitService {

    // Wide enough for any real visit, and valid PostgreSQL dates
    private static final LocalDate EARLIEST = LocalDate.of(1900, 1, 1);
    private static final LocalDate LATEST = LocalDate.of(2999, 12, 31);
    private static final BigDecimal USUAL_DOSE_LITRES = BigDecimal.valueOf(200);

    private final VisitRepository visits;
    private final FarmerRepository farmers;
    private final PlotRepository plots;
    private final ProductRepository products;
    private final SprayRepository sprays;
    private final PlotSeason season;
    private final VisitMapper mapper;
    private final Clock clock;

    @Transactional(readOnly = true)
    public PageResponse<VisitDto> list(Long consultantId, Long farmerId, Long villageId, LocalDate from,
            LocalDate to, int page, int size) {
        return page(visits.search(consultantId, farmerId, villageId,
                from == null ? EARLIEST : from, to == null ? LATEST : to, PageRequest.of(page, size)), false);
    }

    @Transactional(readOnly = true)
    public PageResponse<VisitDto> listByUser(Long userId, int page, int size) {
        return page(visits.findByUser(userId, PageRequest.of(page, size)), true);
    }

    @Transactional(readOnly = true)
    public VisitDto get(Long consultantId, Long visitId) {
        return mapper.visit(find(consultantId, visitId), false);
    }

    @Transactional(readOnly = true)
    public VisitDto getByUser(Long userId, Long visitId) {
        return mapper.visit(visits.findByIdAndFarmerUserId(visitId, userId)
                .orElseThrow(() -> ApiException.notFound("Visit")), true);
    }

    public VisitDto create(Long consultantId, VisitRequest request) {
        Visit visit = new Visit();
        visit.setFarmer(lockFarmer(consultantId, request.farmerId()));
        if (visits.justSaved(request.farmerId(), request.plotId(), request.visitDate(), request.farmCondition().name(),
                Text.clean(request.cropStage()), Text.cleanNote(request.problems()),
                Text.cleanNote(request.observations()), request.sprays().size())) {
            throw ApiException.conflict("This visit was already saved a moment ago. Open it in the list to change it.");
        }
        return save(consultantId, visit, request);
    }

    public VisitDto update(Long consultantId, Long visitId, VisitRequest request) {
        Farmer farmer = lockFarmerOf(consultantId, visitId);
        if (!farmer.getId().equals(request.farmerId())) {
            throw ApiException.badRequest("A visit cannot be moved to another farmer");
        }
        Visit visit = find(consultantId, visitId);
        return save(consultantId, visit, request);
    }

    /** Changes one spray and leaves the rest of its visit alone. */
    public SprayDto updateSpray(Long consultantId, Long sprayId, SprayRequest request) {
        Spray spray = sprays.findByIdAndVisitFarmerConsultantId(sprayId, consultantId)
                .orElseThrow(() -> ApiException.notFound("Spray"));
        lockFarmer(consultantId, spray.getVisit().getFarmer().getId());
        fill(consultantId, spray, request);
        sprays.saveAndFlush(spray);
        return mapper.sprays(List.of(spray)).getFirst();
    }

    /** For a visit saved by mistake. */
    public void delete(Long consultantId, Long visitId) {
        Farmer farmer = lockFarmerOf(consultantId, visitId);
        visits.delete(find(consultantId, visitId));
        reschedule(farmer);
    }

    private VisitDto save(Long consultantId, Visit visit, VisitRequest request) {
        Farmer farmer = visit.getFarmer();
        LocalDate today = LocalDate.now(clock);
        if (request.visitDate().isAfter(today)) {
            throw ApiException.badRequest("Visit date cannot be in the future");
        }
        LocalDate next = request.nextVisitDate() != null ? request.nextVisitDate()
                : request.visitDate().plusDays(farmer.getVisitIntervalDays());
        if (!next.isAfter(request.visitDate())) {
            throw ApiException.badRequest("Next visit must be after the visit date");
        }
        Farmer.requireSensibleTime(request.nextVisitFrom(), request.nextVisitTo());
        boolean planChanged = !next.equals(visit.getNextVisitDate())
                || !Objects.equals(request.nextVisitFrom(), visit.getNextVisitFrom())
                || !Objects.equals(request.nextVisitTo(), visit.getNextVisitTo())
                || !request.visitDate().equals(visit.getVisitDate());
        Plot plot = plotFor(visit, farmer, request.plotId());
        startSeason(visit, plot, request, today);
        visit.setPlot(plot);
        visit.setVisitDate(request.visitDate());
        visit.setCycleStart(plot == null ? null : request.cycleStart());
        visit.setCropStage(Text.clean(request.cropStage()));
        visit.setFarmCondition(request.farmCondition());
        visit.setProblems(Text.cleanNote(request.problems()));
        visit.setObservations(Text.cleanNote(request.observations()));
        visit.setNextVisitDate(next);
        visit.setNextVisitFrom(request.nextVisitFrom());
        visit.setNextVisitTo(request.nextVisitTo());
        setSprays(consultantId, visit, request.sprays());
        visits.saveAndFlush(visit);
        stopSprays(visit, request.stopSprayIds() == null ? List.of() : request.stopSprayIds());
        if (planChanged) { // correcting a note must not undo a date chosen on the planning page
            reschedule(farmer);
        }
        return mapper.visit(visit, false);
    }

    /** The consultant can set the pruning date while visiting. Changing an older visit leaves the plot alone. */
    private void startSeason(Visit visit, Plot plot, VisitRequest request, LocalDate today) {
        LocalDate start = request.cycleStart();
        boolean unchanged = visit.getId() != null && Objects.equals(start, visit.getCycleStart());
        if (plot == null || start == null || unchanged) {
            return;
        }
        PlotSeason.requireSensible(start, today);
        if (!visits.existsByPlotIdAndVisitDateGreaterThan(plot.getId(), request.visitDate())) {
            season.start(plot, start);
        }
    }

    /** Sprays that were saved before keep their row, and with it the farmer's "done" mark. */
    private void setSprays(Long consultantId, Visit visit, List<SprayRequest> requests) {
        Map<Long, Spray> saved = visit.getSprays().stream().collect(Collectors.toMap(Spray::getId, s -> s));
        List<Spray> kept = new ArrayList<>();
        for (SprayRequest r : requests) {
            Spray spray = r.id() == null ? new Spray() : saved.remove(r.id());
            if (spray == null) {
                throw ApiException.notFound("Spray");
            }
            spray.setVisit(visit);
            spray.setPosition(kept.size());
            fill(consultantId, spray, r);
            kept.add(spray);
        }
        visit.getSprays().clear();
        visit.getSprays().addAll(kept);
    }

    private void fill(Long consultantId, Spray spray, SprayRequest r) {
        LocalDate visited = spray.getVisit().getVisitDate();
        if (r.date().isBefore(visited)) {
            throw ApiException.badRequest("A spray cannot be planned before the visit date");
        }
        if (r.date().isAfter(visited.plusYears(1))) {
            throw ApiException.badRequest("Check the spray dates: one is more than a year after the visit");
        }
        spray.setSprayDate(r.date());
        // The farmer's mark stays, but a spray is never given before its own day
        if (spray.getDoneOn() != null && spray.getDoneOn().isBefore(r.date())) {
            spray.setDoneOn(r.date().isAfter(LocalDate.now(clock)) ? null : r.date());
        }
        spray.setWaterLitres(r.waterLitres());
        spray.setDoseLitres(r.waterLitres() == null ? null : r.doseLitres() == null ? USUAL_DOSE_LITRES : r.doseLitres());
        spray.setApplicationMethod(r.applicationMethod());
        spray.setInstructions(Text.cleanNote(r.instructions()));
        spray.getProducts().clear();
        r.products().forEach(p -> spray.getProducts().add(product(consultantId, spray, p)));
    }

    private SprayProduct product(Long consultantId, Spray spray, SprayProductRequest request) {
        Product product = products.findByIdAndConsultantId(request.productId(), consultantId)
                .orElseThrow(() -> ApiException.notFound("Product"));
        SprayProduct item = new SprayProduct();
        item.setSpray(spray);
        item.setPosition(spray.getProducts().size());
        item.setProduct(product);
        item.setProductName(product.getName());
        item.setProductType(product.getType());
        item.setDose(request.dose());
        item.setUnit(request.unit());
        return item;
    }

    /** Calls off sprays of earlier visits. Leaving one out of the list brings it back. */
    private void stopSprays(Visit visit, List<Long> ids) {
        sprays.findByStoppedByVisitId(visit.getId()).forEach(s -> s.setStoppedByVisitId(null));
        for (Spray spray : sprays.findByIdInAndVisitFarmerId(ids, visit.getFarmer().getId())) {
            if (!spray.getVisit().getId().equals(visit.getId()) && spray.getDoneOn() == null) {
                spray.setStoppedByVisitId(visit.getId());
            }
        }
    }

    /** An old visit may keep its plot even after that plot was removed from the farm. */
    private Plot plotFor(Visit visit, Farmer farmer, Long plotId) {
        if (plotId == null) {
            return null;
        }
        if (visit.getPlot() != null && visit.getPlot().getId().equals(plotId)) {
            return visit.getPlot();
        }
        return plots.findByIdAndFarmerIdAndActiveTrue(plotId, farmer.getId())
                .orElseThrow(() -> ApiException.notFound("Plot"));
    }

    private PageResponse<VisitDto> page(Page<Visit> found, boolean forFarmer) {
        return new PageResponse<>(mapper.visits(found.getContent(), forFarmer), found.getNumber(), found.getSize(),
                found.getTotalElements(), found.getTotalPages());
    }

    private void reschedule(Farmer farmer) {
        visits.latestPlan(farmer.getId()).ifPresentOrElse(
                v -> farmer.planVisit(v.getNextVisitDate(), v.getNextVisitFrom(), v.getNextVisitTo()),
                () -> farmer.planVisit(LocalDate.now(clock), null, null));
    }

    private Visit find(Long consultantId, Long visitId) {
        return visits.findByIdAndFarmerConsultantId(visitId, consultantId)
                .orElseThrow(() -> ApiException.notFound("Visit"));
    }

    /** Waits for others who are changing this farmer's visits. The visit is read after that, so it is up to date. */
    private Farmer lockFarmerOf(Long consultantId, Long visitId) {
        return lockFarmer(consultantId, visits.farmerOf(visitId, consultantId)
                .orElseThrow(() -> ApiException.notFound("Visit")));
    }

    private Farmer lockFarmer(Long consultantId, Long farmerId) {
        return farmers.lock(farmerId, consultantId).orElseThrow(() -> ApiException.notFound("Farmer"));
    }
}
