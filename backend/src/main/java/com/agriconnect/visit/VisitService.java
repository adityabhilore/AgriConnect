package com.agriconnect.visit;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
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
import com.agriconnect.message.MessageService;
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
    /** An older visit without anything left to give is only put on record: no message for the farmer. */
    private static final int NEWS_DAYS = 15;

    private final VisitRepository visits;
    private final FarmerRepository farmers;
    private final PlotRepository plots;
    private final ProductRepository products;
    private final SprayRepository sprays;
    private final PlotSeason season;
    private final MessageService messages;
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
        // Sent again because the answer got lost on a bad connection. A spray and then a drip fertilizer are two visits.
        List<Object> asked = request.sprays().stream().map(VisitService::content).toList();
        boolean sentTwice = visits.justSaved(request.farmerId(), request.plotId(), request.visitDate(),
                        request.farmCondition().name(), Text.clean(request.cropStage()),
                        Text.cleanNote(request.problems()), Text.cleanNote(request.observations())).stream()
                .anyMatch(v -> v.getSprays().stream().map(VisitService::content).toList().equals(asked));
        if (sentTwice) {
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
        List<Object> before = advice(spray);
        boolean toGive = toGive(spray);
        fill(consultantId, spray, request);
        sprays.saveAndFlush(spray);
        if ((toGive || toGive(spray)) && !before.equals(advice(spray))) {
            messages.aboutVisit(spray.getVisit().getFarmer().getId(), spray.getVisit().getId(), false, false);
        }
        return mapper.sprays(List.of(spray)).getFirst();
    }

    /** For a visit saved by mistake. */
    public void delete(Long consultantId, Long visitId) {
        Farmer farmer = lockFarmerOf(consultantId, visitId);
        Farmer.Plan before = farmer.plan();
        Visit visit = find(consultantId, visitId);
        LocalDate said = visit.getNextVisitDate();
        visits.delete(visit);
        boolean plannedElsewhere = said == null && before.date() != null;
        if (!plannedElsewhere && reschedule(farmer, said) && !before.equals(farmer.plan())) {
            messages.aboutNextVisit(List.of(farmer.getId()));
        }
    }

    private VisitDto save(Long consultantId, Visit visit, VisitRequest request) {
        Farmer farmer = visit.getFarmer();
        LocalDate today = LocalDate.now(clock);
        if (request.visitDate().isAfter(today)) {
            throw ApiException.badRequest("Visit date cannot be in the future");
        }
        LocalDate next = request.nextVisitDate();
        if (next != null && !next.isAfter(request.visitDate())) {
            throw ApiException.badRequest("Next visit must be after the visit date");
        }
        Farmer.requireSensibleTime(request.nextVisitFrom(), request.nextVisitTo());
        LocalDate saidBefore = visit.getNextVisitDate();
        boolean planChanged = !Objects.equals(next, saidBefore)
                || !Objects.equals(request.nextVisitFrom(), visit.getNextVisitFrom())
                || !Objects.equals(request.nextVisitTo(), visit.getNextVisitTo())
                || !request.visitDate().equals(visit.getVisitDate());
        boolean isNew = visit.getId() == null;
        List<Object> adviceBefore = isNew ? List.of() : advice(visit);
        Farmer.Plan planBefore = farmer.plan();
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
        visit.setNextVisitFrom(next == null ? null : request.nextVisitFrom());
        visit.setNextVisitTo(next == null ? null : request.nextVisitTo());
        setSprays(consultantId, visit, request.sprays());
        visits.saveAndFlush(visit);
        boolean stopped = stopSprays(visit, request.stopSprayIds() == null ? List.of() : request.stopSprayIds());
        if (next == null && saidBefore == null) {
            forgetPassed(farmer, visit.getVisitDate());
        } else if (planChanged) { // correcting a note must not undo a date chosen on the planning page
            reschedule(farmer, saidBefore);
        }
        boolean planMoved = !planBefore.equals(farmer.plan());
        boolean news = !visit.getVisitDate().isBefore(today.minusDays(NEWS_DAYS))
                || visit.getSprays().stream().anyMatch(this::toGive);
        if (news && (isNew || stopped || !adviceBefore.equals(advice(visit)))) {
            messages.aboutVisit(farmer.getId(), visit.getId(), isNew, isNew || planMoved);
        } else if (planMoved) {
            messages.aboutNextVisit(List.of(farmer.getId()));
        }
        return mapper.visit(visit, false);
    }

    /** What the farmer reads of a visit, to see whether a correction is worth a message. */
    private static List<Object> advice(Visit v) {
        List<Object> all = new ArrayList<>(Arrays.asList(v.getPlot() == null ? null : v.getPlot().getId(),
                v.getVisitDate(), v.getCycleStart(), v.getCropStage(), v.getFarmCondition(), v.getProblems(),
                v.getObservations()));
        v.getSprays().forEach(s -> all.add(advice(s)));
        return all;
    }

    private static List<Object> advice(Spray s) {
        return Arrays.asList(s.getSprayDate(), plain(s.getWaterLitres()), plain(s.getDoseLitres()),
                s.getApplicationMethod(), s.getInstructions(), s.getProducts().stream()
                        .map(p -> List.of(p.getProductName(), plain(p.getDose()), p.getUnit())).toList());
    }

    /** All the consultant writes in a spray, the same for one that is saved and one that is asked for */
    private static Object content(Spray s) {
        return Arrays.asList(s.getSprayDate(), plain(s.getWaterLitres()), s.getApplicationMethod(),
                s.getInstructions(), s.getProducts().stream()
                        .map(p -> List.of(p.getProduct().getId(), plain(p.getDose()), p.getUnit())).toList());
    }

    private static Object content(SprayRequest s) {
        return Arrays.asList(s.date(), plain(s.waterLitres()), s.applicationMethod(),
                Text.cleanNote(s.instructions()), s.products().stream()
                        .map(p -> List.of(p.productId(), plain(p.dose()), p.unit())).toList());
    }

    /** 2 and 2.00 are the same amount */
    private static BigDecimal plain(BigDecimal value) {
        return value == null ? null : value.stripTrailingZeros();
    }

    private boolean toGive(Spray s) {
        return s.getDoneOn() == null && s.getStoppedByVisitId() == null
                && !s.getSprayDate().isBefore(LocalDate.now(clock));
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

    /** Calls off sprays of earlier visits. Leaving one out of the list brings it back. Answers whether any changed. */
    private boolean stopSprays(Visit visit, List<Long> ids) {
        List<Spray> before = sprays.findByStoppedByVisitId(visit.getId());
        before.forEach(s -> s.setStoppedByVisitId(null));
        Set<Long> stopped = new HashSet<>();
        for (Spray spray : sprays.findByIdInAndVisitFarmerId(ids, visit.getFarmer().getId())) {
            if (!spray.getVisit().getId().equals(visit.getId()) && spray.getDoneOn() == null) {
                spray.setStoppedByVisitId(visit.getId());
                stopped.add(spray.getId());
            }
        }
        return !stopped.equals(before.stream().map(Spray::getId).collect(Collectors.toSet()));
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

    /**
     * Plans what the latest visit says. When it says nothing, a day that was planned in another way stays.
     * Answers false when no visit is left to plan from.
     *
     * @param said the day that the changed or deleted visit had planned until now
     */
    private boolean reschedule(Farmer farmer, LocalDate said) {
        Optional<Visit> latest = visits.latestPlan(farmer.getId());
        if (latest.isEmpty()) {
            farmer.planVisit(LocalDate.now(clock), null, null);
            return false;
        }
        Visit v = latest.get();
        if (v.getNextVisitDate() != null) {
            farmer.planVisit(v.getNextVisitDate(), v.getNextVisitFrom(), v.getNextVisitTo());
        } else if (said != null && said.equals(farmer.getNextVisitDate())) {
            farmer.planVisit(null, null, null);
        } else {
            forgetPassed(farmer, v.getVisitDate());
        }
        return true;
    }

    /** The planned visit has taken place, and when the next one is, is not known yet. */
    private static void forgetPassed(Farmer farmer, LocalDate visited) {
        if (farmer.getNextVisitDate() != null && !farmer.getNextVisitDate().isAfter(visited)) {
            farmer.planVisit(null, null, null);
        }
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
