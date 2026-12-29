package com.agriconnect.visit;

import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;

import lombok.RequiredArgsConstructor;

/** Who needs a visit, and when. Only active farmers are scheduled. */
@Service
@RequiredArgsConstructor
class ScheduleService {

    enum Status {
        OVERDUE, TODAY, UPCOMING
    }

    /** @param daysOverdue 0 unless overdue */
    record ScheduledVisit(Long farmerId, String fullName, String mobile, Long villageId, String villageName,
            String crops, LocalDate lastVisitDate, LocalDate nextVisitDate, Status status, long daysOverdue) {
    }

    private final JdbcClient jdbc;
    private final Clock clock;

    /** Everything overdue or due within the given number of days, earliest first. */
    List<ScheduledVisit> list(Long consultantId, Long villageId, Status status, int days) {
        LocalDate today = LocalDate.now(clock);
        return jdbc.sql("""
                select f.id, u.full_name, u.mobile, f.village_id, v.name as village_name, f.next_visit_date,
                       (select max(visit_date) from visits where farmer_id = f.id) as last_visit_date,
                       (select string_agg(distinct c.name, ', ') from plots p join crops c on c.id = p.crop_id
                        where p.farmer_id = f.id and p.active) as crops
                from farmers f
                join users u on u.id = f.user_id
                join villages v on v.id = f.village_id
                where f.consultant_id = :consultantId and u.active
                  and (cast(:villageId as bigint) is null or f.village_id = :villageId)
                  and f.next_visit_date <= :until
                order by f.next_visit_date, lower(v.name), lower(u.full_name)
                """)
                .param("consultantId", consultantId)
                .param("villageId", villageId)
                .param("until", today.plusDays(days))
                .query((rs, row) -> {
                    LocalDate next = rs.getObject("next_visit_date", LocalDate.class);
                    return new ScheduledVisit(rs.getLong("id"), rs.getString("full_name"), rs.getString("mobile"),
                            rs.getLong("village_id"), rs.getString("village_name"), rs.getString("crops"),
                            rs.getObject("last_visit_date", LocalDate.class), next, statusOf(next, today),
                            Math.max(0, ChronoUnit.DAYS.between(next, today)));
                })
                .list().stream()
                .filter(v -> status == null || v.status() == status)
                .toList();
    }

    @Transactional
    void plan(Long consultantId, LocalDate date, List<Long> farmerIds) {
        LocalDate today = LocalDate.now(clock);
        if (date.isBefore(today)) {
            throw ApiException.badRequest("Choose today or a later date");
        }
        if (date.isAfter(today.plusYears(1))) {
            throw ApiException.badRequest("Choose a date within one year");
        }
        Set<Long> ids = Set.copyOf(farmerIds);
        int planned = jdbc.sql("""
                update farmers set next_visit_date = :date
                where consultant_id = :consultantId and id in (:ids)
                  and user_id in (select id from users where active)
                """)
                .param("date", date).param("consultantId", consultantId).param("ids", ids)
                .update();
        if (planned != ids.size()) {
            throw ApiException.notFound("Farmer"); // and nobody's visit is changed
        }
    }

    private static Status statusOf(LocalDate next, LocalDate today) {
        if (next.isBefore(today)) {
            return Status.OVERDUE;
        }
        return next.isEqual(today) ? Status.TODAY : Status.UPCOMING;
    }
}
