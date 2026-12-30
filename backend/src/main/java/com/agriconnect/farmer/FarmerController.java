package com.agriconnect.farmer;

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
import com.agriconnect.farmer.FarmerDtos.AddPlotRequest;
import com.agriconnect.farmer.FarmerDtos.CreateFarmerRequest;
import com.agriconnect.farmer.FarmerDtos.FarmerDetail;
import com.agriconnect.farmer.FarmerDtos.FarmerSummary;
import com.agriconnect.farmer.FarmerDtos.MobilesRequest;
import com.agriconnect.farmer.FarmerDtos.RenewRequest;
import com.agriconnect.farmer.FarmerDtos.ResetPasswordRequest;
import com.agriconnect.farmer.FarmerDtos.UpdateFarmerRequest;
import com.agriconnect.farmer.FarmerDtos.UpdatePlotRequest;
import com.agriconnect.security.CurrentUser;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/farmers")
@RequiredArgsConstructor
class FarmerController {

    private final FarmerService farmers;

    @GetMapping
    PageResponse<FarmerSummary> list(@AuthenticationPrincipal CurrentUser me,
            @RequestParam(defaultValue = "true") boolean active,
            @RequestParam(required = false) Long villageId,
            @RequestParam(required = false) Long cropId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return farmers.list(me.id(), active, villageId, cropId, search, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    FarmerDetail create(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody CreateFarmerRequest body) {
        return farmers.create(me.id(), body);
    }

    /** Before farmers are added from an Excel file: which of these numbers are taken? */
    @PostMapping("/registered")
    List<String> registered(@Valid @RequestBody MobilesRequest body) {
        return farmers.registered(body.mobiles());
    }

    @GetMapping("/{id}")
    FarmerDetail get(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        return farmers.get(me.id(), id);
    }

    @PutMapping("/{id}")
    FarmerDetail update(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @Valid @RequestBody UpdateFarmerRequest body) {
        return farmers.update(me.id(), id, body);
    }

    @PostMapping("/{id}/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void resetPassword(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @Valid @RequestBody ResetPasswordRequest body) {
        farmers.resetPassword(me.id(), id, body.password());
    }

    @PostMapping("/{id}/plots")
    @ResponseStatus(HttpStatus.CREATED)
    FarmerDetail addPlot(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @Valid @RequestBody AddPlotRequest body) {
        return farmers.addPlot(me.id(), id, body);
    }

    @PutMapping("/{id}/plots/{plotId}")
    FarmerDetail updatePlot(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @PathVariable Long plotId, @Valid @RequestBody UpdatePlotRequest body) {
        return farmers.updatePlot(me.id(), id, plotId, body);
    }

    @PostMapping("/{id}/plots/{plotId}/renew")
    FarmerDetail renewPlot(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @PathVariable Long plotId, @Valid @RequestBody RenewRequest body) {
        return farmers.renewPlot(me.id(), id, plotId, body);
    }

    @DeleteMapping("/{id}/plots/{plotId}")
    FarmerDetail removePlot(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @PathVariable Long plotId, @RequestParam(defaultValue = "false") boolean cancelFee) {
        return farmers.removePlot(me.id(), id, plotId, cancelFee);
    }
}
