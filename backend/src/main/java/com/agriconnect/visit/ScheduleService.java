package com.agriconnect.visit;

import java.sql.ResultSet;
import java.sql.Types;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;
import com.agriconnect.farmer.Farmer;
import com.agriconnect.farmer.Farmer.Plan;
import com.agriconnect.message.MessageService;

import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;

/** Who needs a visit, and when. Only active farmers are scheduled. */
@Service
@RequiredArgsConstructor
class ScheduleService {

    enum Status {
        OVERDUE, TODAY, UPCOMING, UNPLANNED
    }

    /** @param nextVisitDate empty when unplanned
     *  @param daysOverdue   0 unless overdue */
    record ScheduledVisit(Long farmerId, String fullName, String mobile, Long villageId, String villageName,
            String crops, LocalDate lastVisitDate, LocalDate nextVisitDate, LocalTime nextVisitFrom,
            LocalTime nextVisitTo, Status status, long daysOverdue) {
    }

    /** @param to may be empty: "at 11" instead of "11 to 11:30" */
    record VisitTime(@NotNull Long farmerId, @NotNull LocalTime from, LocalTime to) {
    }

    private final JdbcClient jdbc;
    private final MessageService messages;
    private final Clock clock;

    /** Everything overdue or due within the given number of days, earliest first, and then the farmers without a date. */
    List<ScheduledVisit> list(Long consultantId, Long villageId, Status status, int days) {
        LocalDate today = LocalDate.now(clock);
        return jdbc.sql("""
                select f.id, u.full_name, u.mobile, f.village_id, v.name as village_name, f.next_visit_date,
                       f.next_visit_from, f.next_visit_to,
                       (select max(visit_date) from visits where farmer_id = f.id) as last_visit_date,
                       (select string_agg(distinct c.name, ', ') from plots p join crops c on c.id = p.crop_id
                        where p.farmer_id = f.id and p.active) as crops
                from farmers f
                join users u on u.id = f.user_id
                join villages v on v.id = f.village_id
                where f.consultant_id = :consultantId and u.active
                  and (cast(:villageId as bigint) is null or f.village_id = :villageId)
                  and (f.next_visit_date <= :until or f.next_visit_date is null)
                order by f.next_visit_date nulls last, f.next_visit_from nulls last, lower(v.name), lower(u.full_name)
                """)
                .param("consultantId", consultantId)
                .param("villageId", villageId)
                .param("until", today.plusDays(days))
                .query((rs, row) -> {
                    LocalDate next = rs.getObject("next_visit_date", LocalDate.class);
                    return new ScheduledVisit(rs.getLong("id"), rs.getString("full_name"), rs.getString("mobile"),
                            rs.getLong("village_id"), rs.getString("village_name"), rs.getString("crops"),
                            rs.getObject("last_visit_date", LocalDate.class), next,
                            rs.getObject("next_visit_from", LocalTime.class),
                            rs.getObject("next_visit_to", LocalTime.class), statusOf(next, today),
                            next == null ? 0 : Math.max(0, ChronoUnit.DAYS.between(next, today)));
                })
                .list().stream()
                .filter(v -> status == null || v.status() == status)
                .toList();
    }

    /** @param times for some or all of the farmers; the others are visited at any time of the day */
    @Transactional
    void plan(Long consultantId, LocalDate date, List<Long> farmerIds, List<VisitTime> times) {
        LocalDate today = LocalDate.now(clock);
        if (date.isBefore(today)) {
            throw ApiException.badRequest("Choose today or a later date");
        }
        if (date.isAfter(today.plusYears(1))) {
            throw ApiException.badRequest("Choose a date within one year");
        }
        Set<Long> ids = Set.copyOf(farmerIds);
        for (VisitTime time : times) {
            if (!ids.contains(time.farmerId())) {
                throw ApiException.badRequest("A time is given for a farmer who is not chosen");
            }
            Farmer.requireSensibleTime(time.from(), time.to());
        }
        Map<Long, Plan> before = new HashMap<>();
        jdbc.sql("""
                select id, next_visit_date, next_visit_from, next_visit_to from farmers
                where consultant_id = :consultantId and id in (:ids) order by id for update
                """)
                .param("consultantId", consultantId).param("ids", ids)
                .query((ResultSet rs) -> {
                    before.put(rs.getLong("id"), new Plan(rs.getObject("next_visit_date", LocalDate.class),
                            rs.getObject("next_visit_from", LocalTime.class),
                            rs.getObject("next_visit_to", LocalTime.class)));
                });
        int planned = jdbc.sql("""
                update farmers set next_visit_date = :date, next_visit_from = null, next_visit_to = null
                where consultant_id = :consultantId and id in (:ids)
                  and user_id in (select id from users where active)
                """)
                .param("date", date).param("consultantId", consultantId).param("ids", ids)
                .update();
        if (planned != ids.size()) {
            throw ApiException.notFound("Farmer"); // and nobody's visit is changed
        }
        Map<Long, Plan> after = new HashMap<>();
        ids.forEach(id -> after.put(id, new Plan(date, null, null)));
        for (VisitTime time : times) {
            after.put(time.farmerId(), new Plan(date, time.from(), time.to()));
            jdbc.sql("update farmers set next_visit_from = :from, next_visit_to = :to where id = :id")
                    .param("from", time.from()).param("to", time.to(), Types.TIME).param("id", time.farmerId())
                    .update();
        }
        messages.aboutNextVisit(ids.stream().filter(id -> !after.get(id).equals(before.get(id))).toList());
    }

    private static Status statusOf(LocalDate next, LocalDate today) {
        if (next == null) {
            return Status.UNPLANNED;
        }
        if (next.isBefore(today)) {
            return Status.OVERDUE;
        }
        return next.isEqual(today) ? Status.TODAY : Status.UPCOMING;
    }
}
