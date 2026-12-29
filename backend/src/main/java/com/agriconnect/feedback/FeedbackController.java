package com.agriconnect.feedback;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.agriconnect.common.PageResponse;
import com.agriconnect.feedback.FeedbackService.FeedbackDto;
import com.agriconnect.feedback.FeedbackService.Summary;
import com.agriconnect.security.CurrentUser;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/feedback")
@RequiredArgsConstructor
class FeedbackController {

    private final FeedbackService feedback;

    @GetMapping
    PageResponse<FeedbackDto> list(@AuthenticationPrincipal CurrentUser me,
            @RequestParam(required = false) @Min(1) @Max(5) Integer rating,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return feedback.list(me.id(), rating, page, size);
    }

    @GetMapping("/summary")
    Summary summary(@AuthenticationPrincipal CurrentUser me) {
        return feedback.summary(me.id());
    }
}
