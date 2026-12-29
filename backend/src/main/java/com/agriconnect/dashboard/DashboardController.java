package com.agriconnect.dashboard;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.agriconnect.security.CurrentUser;
import com.fasterxml.jackson.annotation.JsonUnwrapped;

import lombok.RequiredArgsConstructor;

/** Acres, crops and visits count active farmers only. Money counts everyone who still owes or has paid. */
@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
class DashboardController {

    /** @param averageRating empty until there is feedback
     *  @param received      payments between the dates that were asked for */
    record Numbers(long totalFarmers, long activeFarmers, long inactiveFarmers, long overdueVisits,
            long visitsDueToday, long visitsDueThisWeek, long visitsDoneThisMonth, BigDecimal totalAcres,
            long villages, long crops, long products, long spraysToday, BigDecimal totalFee, BigDecimal totalPaid,
            BigDecimal totalOutstanding, long farmersWithDues, BigDecimal received, long paymentsReceived,
            BigDecimal averageRating) {
    }

    record Share(Long id, String name, long farmers, BigDecimal acres) {
    }

    record Dashboard(@JsonUnwrapped Numbers numbers, List<Share> cropShares, List<Share> villageShares) {
    }

    private final JdbcClient jdbc;
    private final Clock clock;

    /** @param from first day of the payments to add up; since the beginning when empty
     *  @param to   last day; until now when empty */
    @GetMapping
    Dashboard get(@AuthenticationPrincipal CurrentUser me, @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        LocalDate today = LocalDate.now(clock);
        Numbers numbers = jdbc.sql("""
                select farmers.*, money.*, received.*,
                       (select coalesce(sum(p.area_acres), 0) from plots p
                        join farmers f on f.id = p.farmer_id join users u on u.id = f.user_id
                        where f.consultant_id = :id and u.active and p.active) as total_acres,
                       (select count(*) from villages where consultant_id = :id) as villages,
                       (select count(*) from crops where consultant_id = :id and active) as crops,
                       (select count(*) from products where consultant_id = :id and active) as products,
                       (select count(*) from sprays s join visits v on v.id = s.visit_id
                        join farmers f on f.id = v.farmer_id join users u on u.id = f.user_id
                        where f.consultant_id = :id and u.active and s.spray_date = :today
                          and s.stopped_by_visit_id is null) as sprays_today,
                       (select count(*) from visits v join farmers f on f.id = v.farmer_id
                        where f.consultant_id = :id and v.visit_date between :monthStart and :today)
                           as visits_done_this_month,
                       (select round(avg(b.rating), 1) from feedback b join farmers f on f.id = b.farmer_id
                        where f.consultant_id = :id) as average_rating
                from (select count(*) as total_farmers,
                             count(*) filter (where u.active) as active_farmers,
                             count(*) filter (where not u.active) as inactive_farmers,
                             count(*) filter (where u.active and f.next_visit_date < :today) as overdue_visits,
                             count(*) filter (where u.active and f.next_visit_date = :today) as visits_due_today,
                             count(*) filter (where u.active and f.next_visit_date between :today and :weekEnd)
                                 as visits_due_this_week
                      from farmers f join users u on u.id = f.user_id
                      where f.consultant_id = :id) farmers,
                     (select coalesce(sum(total_fee), 0) as total_fee,
                             coalesce(sum(paid), 0) as total_paid,
                             coalesce(sum(outstanding) filter (where outstanding > 0), 0) as total_outstanding,
                             count(*) filter (where outstanding > 0) as farmers_with_dues
                      from farmer_balances where consultant_id = :id) money,
                     (select coalesce(sum(p.amount), 0) as received, count(*) as payments_received
                      from payments p join farmers f on f.id = p.farmer_id
                      where f.consultant_id = :id and p.voided_at is null
                        and p.paid_on >= coalesce(cast(:from as date), '-infinity')
                        and p.paid_on <= coalesce(cast(:to as date), 'infinity')) received
                """)
                .param("id", me.id())
                .param("today", today)
                .param("weekEnd", today.plusDays(6))
                .param("monthStart", today.withDayOfMonth(1))
                .param("from", from)
                .param("to", to)
                .query(Numbers.class)
                .single();
        return new Dashboard(numbers, shares(me.id(), "crops", "p.crop_id"), shares(me.id(), "villages", "f.village_id"));
    }

    /** Farmers and acres for each crop or village, the largest first. The names are fixed above, never user input. */
    private List<Share> shares(Long consultantId, String table, String key) {
        return jdbc.sql("""
                select t.id, t.name, count(distinct f.id) as farmers, sum(p.area_acres) as acres
                from plots p join farmers f on f.id = p.farmer_id join users u on u.id = f.user_id
                join %s t on t.id = %s
                where f.consultant_id = :id and p.active and u.active
                group by t.id, t.name
                order by acres desc, lower(t.name)
                """.formatted(table, key))
                .param("id", consultantId)
                .query(Share.class)
                .list();
    }
}
