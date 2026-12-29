package com.agriconnect.farmer;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Objects;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import com.agriconnect.common.ApiException;

import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;

/** Counts a plot's days. The day of pruning or planting is day 0, the next day is day 1. */
@Component
@RequiredArgsConstructor
public class PlotSeason {

    private static final int LONGEST_DAYS = 1000;

    private final JdbcClient jdbc;
    private final EntityManager entityManager;

    /** Empty when the days are not counted, or for a date before day 0. */
    public static Integer day(LocalDate start, LocalDate date) {
        if (start == null || date.isBefore(start)) {
            return null;
        }
        return Math.toIntExact(ChronoUnit.DAYS.between(start, date));
    }

    public static void requireSensible(LocalDate start, LocalDate today) {
        if (start != null && Math.abs(ChronoUnit.DAYS.between(start, today)) > LONGEST_DAYS) {
            throw ApiException.badRequest("Check the pruning or planting date: it is too far from today");
        }
    }

    /**
     * Sets day 0. Visits made since that date belong to the same season, so their days follow;
     * visits before it belong to an earlier season and keep their own day 0.
     */
    public void start(Plot plot, LocalDate start) {
        LocalDate old = plot.getCycleStart();
        if (Objects.equals(old, start)) {
            return;
        }
        plot.setCycleStart(start);
        if (start == null) {
            return;
        }
        entityManager.flush();
        jdbc.sql("""
                update visits set cycle_start = :start
                where plot_id = :plotId and visit_date >= :start
                  and cycle_start is not distinct from cast(:old as date)
                """)
                .param("start", start)
                .param("old", old)
                .param("plotId", plot.getId())
                .update();
    }
}
