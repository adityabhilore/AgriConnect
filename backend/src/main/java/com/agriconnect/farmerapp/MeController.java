package com.agriconnect.farmerapp;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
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
import com.agriconnect.farmer.FarmerDtos.FarmerDetail;
import com.agriconnect.farmer.FarmerService;
import com.agriconnect.feedback.FeedbackService;
import com.agriconnect.feedback.FeedbackService.FeedbackDto;
import com.agriconnect.feedback.FeedbackService.FeedbackRequest;
import com.agriconnect.message.MessageService;
import com.agriconnect.message.MessageService.MessageDto;
import com.agriconnect.payment.AccountDtos.AccountDto;
import com.agriconnect.payment.AccountService;
import com.agriconnect.security.CurrentUser;
import com.agriconnect.user.ContactService;
import com.agriconnect.user.ContactService.ContactDto;
import com.agriconnect.visit.SprayService;
import com.agriconnect.visit.VisitDtos.SprayDto;
import com.agriconnect.visit.VisitDtos.VisitDto;
import com.agriconnect.visit.VisitService;
import com.agriconnect.weather.WeatherService;
import com.agriconnect.weather.WeatherService.Forecast;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

/** Everything the farmer app needs. It only ever returns the logged-in farmer's own records. */
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
class MeController {

    private final FarmerService farmers;
    private final VisitService visits;
    private final AccountService accounts;
    private final SprayService sprays;
    private final FeedbackService feedback;
    private final WeatherService weather;
    private final ContactService contact;
    private final MessageService messages;

    @GetMapping("/profile")
    FarmerDetail profile(@AuthenticationPrincipal CurrentUser me) {
        return farmers.getByUser(me.id());
    }

    @GetMapping("/contact")
    ContactDto contact(@AuthenticationPrincipal CurrentUser me) {
        return contact.forFarmer(me.id());
    }

    @GetMapping("/visits")
    PageResponse<VisitDto> visits(@AuthenticationPrincipal CurrentUser me,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return visits.listByUser(me.id(), page, size);
    }

    @GetMapping("/visits/{id}")
    VisitDto visit(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        return visits.getByUser(me.id(), id);
    }

    /** @param on the day the farmer marked it, when the phone had no internet then and sends it later */
    record DoneRequest(@NotNull Boolean done, LocalDate on) {
    }

    @GetMapping("/sprays")
    List<SprayDto> sprays(@AuthenticationPrincipal CurrentUser me) {
        return sprays.listByUser(me.id());
    }

    @PutMapping("/sprays/{id}/done")
    SprayDto markSpray(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @Valid @RequestBody DoneRequest body) {
        return sprays.mark(me.id(), id, body.done(), body.on());
    }

    record ReadRequest(@NotEmpty @Size(max = 100) List<@NotNull Long> ids) {
    }

    @GetMapping("/messages")
    List<MessageDto> messages(@AuthenticationPrincipal CurrentUser me) {
        return messages.listByUser(me.id());
    }

    @PutMapping("/messages/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void readMessages(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody ReadRequest body) {
        messages.read(me.id(), body.ids());
    }

    /** At the village, or where the phone is when the farmer allows that. A place outside India is not used. */
    @GetMapping("/weather")
    Forecast weather(@AuthenticationPrincipal CurrentUser me, @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lon) {
        FarmerDetail farmer = farmers.getByUser(me.id());
        if (lat != null && lon != null && lat > 6 && lat < 37.5 && lon > 68 && lon < 97.5) {
            return weather.near(lat, lon, farmer.villageName(), farmer.taluka(), farmer.district());
        }
        return weather.at(farmer.villageName(), farmer.taluka(), farmer.district());
    }

    @GetMapping("/account")
    AccountDto account(@AuthenticationPrincipal CurrentUser me) {
        return accounts.getByUser(me.id());
    }

    @GetMapping("/feedback")
    PageResponse<FeedbackDto> feedback(@AuthenticationPrincipal CurrentUser me,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return feedback.listByUser(me.id(), page, size);
    }

    @PostMapping("/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    FeedbackDto giveFeedback(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody FeedbackRequest body) {
        return feedback.create(me.id(), body);
    }
}
