package com.agriconnect.farmer;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;
import com.agriconnect.common.PageResponse;
import com.agriconnect.common.Text;
import com.agriconnect.crop.Crop;
import com.agriconnect.crop.CropRepository;
import com.agriconnect.farmer.FarmerDtos.AddPlotRequest;
import com.agriconnect.farmer.FarmerDtos.CreateFarmerRequest;
import com.agriconnect.farmer.FarmerDtos.FarmerDetail;
import com.agriconnect.farmer.FarmerDtos.FarmerSummary;
import com.agriconnect.farmer.FarmerDtos.PlotDto;
import com.agriconnect.farmer.FarmerDtos.RenewRequest;
import com.agriconnect.farmer.FarmerDtos.UpdateFarmerRequest;
import com.agriconnect.farmer.FarmerDtos.UpdatePlotRequest;
import com.agriconnect.message.MessageService;
import com.agriconnect.payment.AccountService;
import com.agriconnect.user.AppUser;
import com.agriconnect.user.PasswordService;
import com.agriconnect.user.Role;
import com.agriconnect.user.UserRepository;
import com.agriconnect.village.Village;
import com.agriconnect.village.VillageRepository;

import lombok.RequiredArgsConstructor;

/** Every method takes the consultant's id, so one consultant can never reach another's farmers. */
@Service
@Transactional
@RequiredArgsConstructor
public class FarmerService {

    /** Of one crop on one farm; the same limit as for a number that is typed in. */
    private static final int MOST_PLOTS = 99;

    private final FarmerRepository farmers;
    private final PlotRepository plots;
    private final FeeAgreementRepository agreements;
    private final UserRepository users;
    private final VillageRepository villages;
    private final CropRepository crops;
    private final PasswordService passwords;
    private final BalanceReader balances;
    private final AccountService accounts;
    private final MessageService messages;
    private final PlotLabels labels;
    private final PlotSeason season;
    private final Clock clock;

    @Transactional(readOnly = true)
    public PageResponse<FarmerSummary> list(Long consultantId, boolean active, Long villageId, Long cropId,
            String search, int page, int size) {
        Page<Farmer> found = farmers.search(consultantId, active, villageId, cropId, Text.likePattern(search),
                PageRequest.of(page, size));
        List<Long> ids = found.map(Farmer::getId).getContent();
        Map<Long, List<Plot>> plotsByFarmer = plots.findByFarmerIdInAndActiveTrueOrderById(ids).stream()
                .collect(Collectors.groupingBy(p -> p.getFarmer().getId()));
        Map<Long, Balance> balanceByFarmer = balances.of(ids);
        return PageResponse.of(found.map(f -> summary(f, plotsByFarmer.getOrDefault(f.getId(), List.of()),
                balanceByFarmer.get(f.getId()))));
    }

    @Transactional(readOnly = true)
    public FarmerDetail get(Long consultantId, Long farmerId) {
        return detail(find(consultantId, farmerId));
    }

    /** The farmer's own profile, for the farmer app. */
    @Transactional(readOnly = true)
    public FarmerDetail getByUser(Long userId) {
        return detail(farmers.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Farmer")));
    }

    public FarmerDetail create(Long consultantId, CreateFarmerRequest request) {
        requireFreeMobile(request.mobile());
        AppUser user = new AppUser(Role.FARMER, Text.clean(request.fullName()), request.mobile());
        passwords.set(user, request.password(), true);
        users.save(user);

        Farmer farmer = new Farmer();
        farmer.setUser(user);
        farmer.setConsultantId(consultantId);
        farmer.setVillage(findVillage(consultantId, request.villageId()));
        farmer.setAddress(Text.clean(request.address()));
        farmer.setVisitIntervalDays(request.visitIntervalDays());
        farmer.setNextVisitDate(request.firstVisitDate() != null ? request.firstVisitDate() : LocalDate.now(clock));
        farmers.save(farmer);

        request.plots().forEach(plot -> createPlot(farmer, plot));
        if (request.firstPayment() != null) {
            accounts.addPayment(consultantId, farmer.getId(), request.firstPayment());
        }
        return detail(farmer);
    }

    /** Those of the numbers that somebody already logs in with, so a farmer from an Excel file is not added twice. */
    @Transactional(readOnly = true)
    public List<String> registered(List<String> mobiles) {
        return users.registered(mobiles);
    }

    public FarmerDetail update(Long consultantId, Long farmerId, UpdateFarmerRequest request) {
        Farmer farmer = lock(consultantId, farmerId);
        AppUser user = farmer.getUser();
        if (!user.getMobile().equals(request.mobile())) {
            requireFreeMobile(request.mobile());
            user.setMobile(request.mobile());
        }
        user.setFullName(Text.clean(request.fullName()));
        user.setActive(request.active());
        farmer.setVillage(findVillage(consultantId, request.villageId()));
        farmer.setAddress(Text.clean(request.address()));
        farmer.setVisitIntervalDays(request.visitIntervalDays());
        Farmer.Plan before = farmer.plan();
        farmer.planVisit(request.nextVisitDate(), request.nextVisitFrom(), request.nextVisitTo());
        if (!before.equals(farmer.plan())) {
            messages.aboutNextVisit(List.of(farmerId));
        }
        return detail(farmer);
    }

    public void resetPassword(Long consultantId, Long farmerId, String password) {
        passwords.set(find(consultantId, farmerId).getUser(), password, true);
    }

    public FarmerDetail addPlot(Long consultantId, Long farmerId, AddPlotRequest request) {
        Farmer farmer = lock(consultantId, farmerId);
        createPlot(farmer, request);
        return detail(farmer);
    }

    public FarmerDetail updatePlot(Long consultantId, Long farmerId, Long plotId, UpdatePlotRequest request) {
        Farmer farmer = lock(consultantId, farmerId);
        Plot plot = findPlot(farmerId, plotId);
        plot.setName(Text.clean(request.name()));
        plot.setAreaAcres(request.areaAcres());
        plot.setVariety(plot.getCrop().variety(request.variety()));
        if (request.plotNumber() != plot.getPlotNumber()) {
            plot.setPlotNumber(freeNumber(farmer, plot.getCrop(), request.plotNumber()));
        }
        PlotSeason.requireSensible(request.cycleStart(), LocalDate.now(clock));
        season.start(plot, request.cycleStart());
        currentAgreement(plotId).setTerms(request.areaAcres(), request.feePerAcre());
        return detail(farmer);
    }

    /** Starts the next yearly agreement, at the crop's current fee unless another is given. */
    public FarmerDetail renewPlot(Long consultantId, Long farmerId, Long plotId, RenewRequest request) {
        Farmer farmer = lock(consultantId, farmerId);
        Plot plot = findPlot(farmerId, plotId);
        LocalDate lastEnd = currentAgreement(plotId).getEndDate();
        LocalDate start = request.startDate() != null ? request.startDate() : lastEnd.plusDays(1);
        if (!start.isAfter(lastEnd)) {
            throw ApiException.badRequest("The current agreement runs until " + lastEnd
                    + ", so the new one must start after that");
        }
        agreements.save(new FeeAgreement(plot, feeOrDefault(request.feePerAcre(), plot.getCrop()), start));
        return detail(farmer);
    }

    /** @param cancelFee also drop the current agreement's fee, e.g. when the plot was added by mistake */
    public FarmerDetail removePlot(Long consultantId, Long farmerId, Long plotId, boolean cancelFee) {
        Farmer farmer = lock(consultantId, farmerId);
        findPlot(farmerId, plotId).setActive(false);
        if (cancelFee) {
            currentAgreement(plotId).cancel();
        }
        return detail(farmer);
    }

    private void createPlot(Farmer farmer, AddPlotRequest request) {
        Crop crop = crops.findByIdAndConsultantId(request.cropId(), farmer.getConsultantId())
                .filter(Crop::isActive)
                .orElseThrow(() -> ApiException.notFound("Crop"));
        Plot plot = new Plot();
        plot.setFarmer(farmer);
        plot.setCrop(crop);
        plot.setName(Text.clean(request.name()));
        plot.setAreaAcres(request.areaAcres());
        plot.setVariety(crop.variety(request.variety()));
        plot.setPlotNumber(freeNumber(farmer, crop, request.plotNumber()));
        PlotSeason.requireSensible(request.cycleStart(), LocalDate.now(clock));
        plot.setCycleStart(request.cycleStart());
        plots.save(plot);
        LocalDate start = request.startDate() != null ? request.startDate() : LocalDate.now(clock);
        agreements.save(new FeeAgreement(plot, feeOrDefault(request.feePerAcre(), crop), start));
    }

    /** @param wanted the first free number when empty */
    private int freeNumber(Farmer farmer, Crop crop, Integer wanted) {
        Set<Integer> used = plots.findByFarmerIdAndCropIdAndActiveTrue(farmer.getId(), crop.getId()).stream()
                .map(Plot::getPlotNumber).collect(Collectors.toSet());
        if (wanted == null) {
            return IntStream.rangeClosed(1, MOST_PLOTS).filter(n -> !used.contains(n)).findFirst()
                    .orElseThrow(() -> ApiException.badRequest("A farmer can have at most " + MOST_PLOTS
                            + " plots of " + crop.getName()));
        }
        if (used.contains(wanted)) {
            throw ApiException.conflict("This farmer already has " + crop.getName() + " " + wanted);
        }
        return wanted;
    }

    private static BigDecimal feeOrDefault(BigDecimal fee, Crop crop) {
        return fee != null ? fee : crop.getFeePerAcre();
    }

    private Farmer find(Long consultantId, Long farmerId) {
        return farmers.findByIdAndConsultantId(farmerId, consultantId)
                .orElseThrow(() -> ApiException.notFound("Farmer"));
    }

    private Farmer lock(Long consultantId, Long farmerId) {
        return farmers.lock(farmerId, consultantId).orElseThrow(() -> ApiException.notFound("Farmer"));
    }

    private Village findVillage(Long consultantId, Long villageId) {
        return villages.findByIdAndConsultantId(villageId, consultantId)
                .orElseThrow(() -> ApiException.notFound("Village"));
    }

    private Plot findPlot(Long farmerId, Long plotId) {
        return plots.findByIdAndFarmerIdAndActiveTrue(plotId, farmerId)
                .orElseThrow(() -> ApiException.notFound("Plot"));
    }

    /** An active plot always has one: it is created with the plot and cancelled only on removal. */
    private FeeAgreement currentAgreement(Long plotId) {
        return agreements.findFirstByPlotIdAndCancelledFalseOrderByStartDateDesc(plotId).orElseThrow();
    }

    private void requireFreeMobile(String mobile) {
        if (users.existsByMobile(mobile)) {
            throw ApiException.conflict("This mobile number is already registered");
        }
    }

    private static FarmerSummary summary(Farmer f, List<Plot> plots, Balance balance) {
        return new FarmerSummary(f.getId(), f.getUser().getFullName(), f.getUser().getMobile(),
                f.getVillage().getId(), f.getVillage().getName(),
                plots.stream().map(p -> p.getCrop().getName()).distinct().toList(),
                plots.stream().map(Plot::getAreaAcres).reduce(BigDecimal.ZERO, BigDecimal::add),
                f.getNextVisitDate(), balance, f.getUser().isActive());
    }

    private FarmerDetail detail(Farmer f) {
        List<Plot> active = plots.findByFarmerIdInAndActiveTrueOrderById(List.of(f.getId()));
        Map<Long, String> label = labels.of(active);
        List<PlotDto> plotDtos = active.stream()
                .map(p -> {
                    FeeAgreement a = currentAgreement(p.getId());
                    return new PlotDto(p.getId(), p.getCrop().getId(), p.getCrop().getName(),
                            label.get(p.getId()), p.getPlotNumber(), p.getVariety(), p.getName(), p.getCycleStart(),
                            p.getAreaAcres(), a.getFeePerAcre(), a.getTotalFee(), a.getStartDate(), a.getEndDate());
                })
                .toList();
        Village v = f.getVillage();
        return new FarmerDetail(f.getId(), f.getUser().getFullName(), f.getUser().getMobile(), v.getId(), v.getName(),
                v.getTaluka(), v.getDistrict(), f.getAddress(), f.getVisitIntervalDays(), f.getNextVisitDate(),
                f.getNextVisitFrom(), f.getNextVisitTo(), f.getUser().isActive(), plotDtos, balances.of(f.getId()));
    }
}
