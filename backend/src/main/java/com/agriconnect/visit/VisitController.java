package com.agriconnect.visit;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.agriconnect.common.PageResponse;
import com.agriconnect.security.CurrentUser;
import com.agriconnect.visit.ScheduleService.ScheduledVisit;
import com.agriconnect.visit.ScheduleService.VisitTime;
import com.agriconnect.visit.VisitDtos.SprayDto;
import com.agriconnect.visit.VisitDtos.SprayRequest;
import com.agriconnect.visit.VisitDtos.VisitDto;
import com.agriconnect.visit.VisitDtos.VisitRequest;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
class VisitController {

    private final VisitService visits;
    private final ScheduleService schedule;
    private final SprayService sprays;

    record PlanRequest(@NotNull LocalDate date, @NotEmpty @Size(max = 1000) List<@NotNull Long> farmerIds,
            @Size(max = 1000) List<@Valid @NotNull VisitTime> times) {
    }

    @GetMapping("/visits")
    PageResponse<VisitDto> list(@AuthenticationPrincipal CurrentUser me,
            @RequestParam(required = false) Long farmerId,
            @RequestParam(required = false) Long villageId,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return visits.list(me.id(), farmerId, villageId, from, to, page, size);
    }

    @PostMapping("/visits")
    @ResponseStatus(HttpStatus.CREATED)
    VisitDto create(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody VisitRequest body) {
        return visits.create(me.id(), body);
    }

    @GetMapping("/visits/{id}")
    VisitDto get(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        return visits.get(me.id(), id);
    }

    @PutMapping("/visits/{id}")
    VisitDto update(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @Valid @RequestBody VisitRequest body) {
        return visits.update(me.id(), id, body);
    }

    @DeleteMapping("/visits/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        visits.delete(me.id(), id);
    }

    @GetMapping("/schedule")
    List<ScheduledVisit> schedule(@AuthenticationPrincipal CurrentUser me,
            @RequestParam(required = false) Long villageId,
            @RequestParam(required = false) ScheduleService.Status status,
            @RequestParam(defaultValue = "15") @Min(0) @Max(1000) int days) {
        return schedule.list(me.id(), villageId, status, days);
    }

    /** Sets the next visit of the chosen farmers, both for a new plan and to move a visit. */
    @PostMapping("/schedule")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void plan(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody PlanRequest body) {
        schedule.plan(me.id(), body.date(), body.farmerIds(), body.times() == null ? List.of() : body.times());
    }

    /** Everything the farmer was told to give, day by day. */
    @GetMapping("/farmers/{farmerId}/sprays")
    List<SprayDto> sprays(@AuthenticationPrincipal CurrentUser me, @PathVariable Long farmerId) {
        return sprays.list(me.id(), farmerId);
    }

    /** Corrects one spray, also of a day that has passed, without opening its visit. */
    @PutMapping("/sprays/{id}")
    SprayDto updateSpray(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @Valid @RequestBody SprayRequest body) {
        return visits.updateSpray(me.id(), id, body);
    }
}
