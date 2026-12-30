package com.agriconnect.feedback;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;
import com.agriconnect.common.PageResponse;
import com.agriconnect.common.Text;
import com.agriconnect.farmer.Farmer;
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

    /** @param average empty until there is feedback
     *  @param counts  how often each rating was given, from 1 star to 5 */
    public record Summary(BigDecimal average, long total, List<Long> counts) {
    }

    private final FeedbackRepository feedback;
    private final FarmerRepository farmers;
    private final VisitRepository visits;
    private final JdbcClient jdbc;
    private final Clock clock;

    @Transactional(readOnly = true)
    public PageResponse<FeedbackDto> list(Long consultantId, Integer rating, int page, int size) {
        return PageResponse.of(feedback.search(consultantId, rating,
                PageRequest.of(page, size)).map(FeedbackDto::of));
    }

    @Transactional(readOnly = true)
    public Summary summary(Long consultantId) {
        return jdbc.sql("""
                select round(avg(b.rating), 1) as average, count(*) as total,
                       array(select count(r.id) from generate_series(1, 5) star
                             left join (select x.id, x.rating from feedback x join farmers y on y.id = x.farmer_id
                                        where y.consultant_id = :id) r on r.rating = star
                             group by star order by star) as counts
                from feedback b join farmers f on f.id = b.farmer_id
                where f.consultant_id = :id
                """)
                .param("id", consultantId)
                .query((rs, row) -> new Summary(rs.getBigDecimal("average"), rs.getLong("total"),
                        List.of((Long[]) rs.getArray("counts").getArray())))
                .single();
    }

    @Transactional(readOnly = true)
    public PageResponse<FeedbackDto> listByUser(Long userId, int page, int size) {
        return PageResponse.of(feedback.findByFarmerUserIdOrderByIdDesc(userId, PageRequest.of(page, size))
                .map(FeedbackDto::of));
    }

    public FeedbackDto create(Long userId, FeedbackRequest request) {
        Farmer farmer = farmers.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Farmer"));
        farmers.lock(farmer.getId(), farmer.getConsultantId()); // fast taps wait for each other
        // The same opinion sent again, by fast taps or because the answer got lost on a bad connection: one is enough
        Optional<Feedback> before = feedback.findFirstByFarmerUserIdAndCreatedAtAfterOrderByIdDesc(userId,
                clock.instant().minus(Duration.ofMinutes(10)));
        if (before.isPresent() && before.get().getRating() == request.rating()
                && Objects.equals(before.get().getComment(), Text.cleanNote(request.comment()))
                && Objects.equals(before.get().getVisit() == null ? null : before.get().getVisit().getId(),
                        request.visitId())) {
            return FeedbackDto.of(before.get());
        }
        Feedback entry = new Feedback();
        entry.setFarmer(farmer);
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
