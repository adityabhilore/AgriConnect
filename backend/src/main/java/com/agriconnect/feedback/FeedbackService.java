package com.agriconnect.feedback;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;
import com.agriconnect.common.PageResponse;
import com.agriconnect.common.Text;
import com.agriconnect.farmer.FarmerRepository;
import com.agriconnect.visit.VisitRepository;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@Service
@Transactional
@RequiredArgsConstructor
public class FeedbackService {

    public record FeedbackRequest(@NotNull @Min(1) @Max(5) Integer rating, @Size(max = 1000) String comment,
            Long visitId) {
    }

    public record FeedbackDto(Long id, Long farmerId, String farmerName, String villageName, Long visitId,
            LocalDate visitDate, int rating, String comment, Instant createdAt) {
        static FeedbackDto of(Feedback f) {
            return new FeedbackDto(f.getId(), f.getFarmer().getId(), f.getFarmer().getUser().getFullName(),
                    f.getFarmer().getVillage().getName(), f.getVisit() == null ? null : f.getVisit().getId(),
                    f.getVisit() == null ? null : f.getVisit().getVisitDate(), f.getRating(), f.getComment(),
                    f.getCreatedAt());
        }
    }

    private final FeedbackRepository feedback;
    private final FarmerRepository farmers;
    private final VisitRepository visits;
    private final Clock clock;

    @Transactional(readOnly = true)
    public PageResponse<FeedbackDto> list(Long consultantId, int page, int size) {
        return PageResponse.of(feedback.findByFarmerConsultantIdOrderByIdDesc(consultantId,
                PageRequest.of(page, size)).map(FeedbackDto::of));
    }

    @Transactional(readOnly = true)
    public PageResponse<FeedbackDto> listByUser(Long userId, int page, int size) {
        return PageResponse.of(feedback.findByFarmerUserIdOrderByIdDesc(userId, PageRequest.of(page, size))
                .map(FeedbackDto::of));
    }

    public FeedbackDto create(Long userId, FeedbackRequest request) {
        Feedback entry = new Feedback();
        entry.setFarmer(farmers.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Farmer")));
        if (request.visitId() != null) {
            entry.setVisit(visits.findByIdAndFarmerUserId(request.visitId(), userId)
                    .orElseThrow(() -> ApiException.notFound("Visit")));
        }
        entry.setRating(request.rating());
        entry.setComment(Text.cleanNote(request.comment()));
        entry.setCreatedAt(clock.instant());
        return FeedbackDto.of(feedback.save(entry));
    }
}
