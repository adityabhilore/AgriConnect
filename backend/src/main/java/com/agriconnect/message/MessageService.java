package com.agriconnect.message;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collection;
import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

/**
 * Messages for the farmer app. They are written together with the change they are about, so there is never one without
 * the other. A message the farmer has not read yet is replaced by a newer one about the same thing: three corrections
 * in a row are one message.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class MessageService {

    private static final int SHOWN = 30;

    public enum Kind {
        VISIT_NEW, VISIT_CHANGED, NEXT_VISIT
    }

    /** @param visitId       empty for a planned visit
     *  @param nextVisitDate for a visit only when it also changed the day of the next one */
    public record MessageDto(Long id, Kind kind, Long visitId, LocalDate visitDate, String plotLabel, String variety,
            String plotName, LocalDate nextVisitDate, LocalTime nextVisitFrom, LocalTime nextVisitTo,
            Instant createdAt, boolean read) {
    }

    private final JdbcClient jdbc;
    private final EntityManager entityManager;
    private final Clock clock;

    /** The newest messages first */
    @Transactional(readOnly = true)
    public List<MessageDto> listByUser(Long userId) {
        return jdbc.sql("""
                select m.*, v.visit_date, l.label, p.variety, p.name as plot_name
                from messages m
                join farmers f on f.id = m.farmer_id
                left join visits v on v.id = m.visit_id
                left join plots p on p.id = v.plot_id
                left join plot_labels l on l.plot_id = p.id
                where f.user_id = :userId
                order by m.id desc
                limit :shown
                """)
                .param("userId", userId).param("shown", SHOWN)
                .query((rs, row) -> new MessageDto(rs.getLong("id"), Kind.valueOf(rs.getString("kind")),
                        rs.getObject("visit_id", Long.class), rs.getObject("visit_date", LocalDate.class),
                        rs.getString("label"), rs.getString("variety"), rs.getString("plot_name"),
                        rs.getObject("next_visit_date", LocalDate.class),
                        rs.getObject("next_visit_from", LocalTime.class),
                        rs.getObject("next_visit_to", LocalTime.class), rs.getTimestamp("created_at").toInstant(),
                        rs.getTimestamp("read_at") != null))
                .list();
    }

    /** Ids of other farmers are left alone. */
    public void read(Long userId, Collection<Long> ids) {
        jdbc.sql("""
                update messages set read_at = :now
                where id in (:ids) and read_at is null
                  and farmer_id = (select id from farmers where user_id = :userId)
                """)
                .param("now", Timestamp.from(clock.instant())).param("ids", ids).param("userId", userId)
                .update();
    }

    /** @param withPlan whether to tell the day of the next visit too */
    public void aboutVisit(Long farmerId, Long visitId, boolean isNew, boolean withPlan) {
        entityManager.flush(); // so the visit and the plan are there for the statements below
        if (withPlan) {
            forgetPlan(List.of(farmerId));
        }
        jdbc.sql("""
                with unread as (
                    delete from messages
                    where farmer_id = :farmerId and read_at is null and visit_id = :visitId
                    returning kind, next_visit_date
                ), facts as (
                    select v.id, v.farmer_id, f.next_visit_date, f.next_visit_from, f.next_visit_to,
                           :isNew or exists (select 1 from unread where kind = 'VISIT_NEW') as is_new,
                           f.next_visit_date >= :today
                               and (:withPlan or exists (select 1 from unread where next_visit_date is not null)) as plan
                    from visits v join farmers f on f.id = v.farmer_id
                    where v.id = :visitId
                )
                insert into messages (farmer_id, kind, visit_id, next_visit_date, next_visit_from, next_visit_to)
                select farmer_id, case when is_new then 'VISIT_NEW' else 'VISIT_CHANGED' end, id,
                       case when plan then next_visit_date end, case when plan then next_visit_from end,
                       case when plan then next_visit_to end
                from facts
                """)
                .param("farmerId", farmerId).param("visitId", visitId).param("isNew", isNew).param("withPlan", withPlan)
                .param("today", LocalDate.now(clock))
                .update();
    }

    /** The next visit of these farmers was planned or moved. A day that has passed is not worth a message. */
    public void aboutNextVisit(Collection<Long> farmerIds) {
        if (farmerIds.isEmpty()) {
            return;
        }
        entityManager.flush();
        forgetPlan(farmerIds);
        jdbc.sql("""
                insert into messages (farmer_id, kind, next_visit_date, next_visit_from, next_visit_to)
                select id, 'NEXT_VISIT', next_visit_date, next_visit_from, next_visit_to
                from farmers where id in (:ids) and next_visit_date >= :today
                """)
                .param("ids", farmerIds).param("today", LocalDate.now(clock))
                .update();
    }

    /** What an unread message says about the next visit is not true any more. */
    private void forgetPlan(Collection<Long> farmerIds) {
        jdbc.sql("delete from messages where farmer_id in (:ids) and kind = 'NEXT_VISIT' and read_at is null")
                .param("ids", farmerIds)
                .update();
        jdbc.sql("""
                update messages set next_visit_date = null, next_visit_from = null, next_visit_to = null
                where farmer_id in (:ids) and read_at is null and next_visit_date is not null
                """)
                .param("ids", farmerIds)
                .update();
    }
}
