package com.agriconnect;

import static org.assertj.core.api.Assertions.assertThat;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Data entered before the day-wise sprays existed must survive the update. */
class MigrationTest extends ApiTestBase {

    @Test
    void oldRecommendationsBecomeSprays() {
        JdbcClient.create(POSTGRES.getPostgresDatabase()).sql("create database before_v2").update();
        var database = POSTGRES.getDatabase("postgres", "before_v2");
        Flyway.configure().dataSource(database).target("1").load().migrate();
        JdbcClient jdbc = JdbcClient.create(database);
        jdbc.sql("""
                insert into users (role, full_name, mobile, password_hash) values
                    ('CONSULTANT', 'C', '9000000001', 'x'), ('FARMER', 'F', '9000000002', 'x');
                insert into villages (consultant_id, name) values (1, 'Ozar');
                insert into crops (consultant_id, name, fee_per_acre) values (1, 'Grapes', 1), (1, 'Onion', 1);
                insert into products (consultant_id, name, type) values (1, 'A', 'FERTILIZER'), (1, 'B', 'FUNGICIDE');
                insert into farmers (user_id, consultant_id, village_id, next_visit_date) values (2, 1, 1, '2026-12-01');
                insert into plots (farmer_id, crop_id, area_acres, active) values
                    (1, 1, 1, false), (1, 1, 1, true), (1, 2, 1, true), (1, 1, 1, true);
                insert into visits (farmer_id, plot_id, visit_date, farm_condition, next_visit_date) values
                    (1, 2, '2026-11-01', 'GOOD', '2026-11-15'), (1, 2, '2026-11-15', 'GOOD', '2026-12-01');
                insert into recommendations (visit_id, position, product_id, product_name, product_type, quantity,
                    unit, water_litres, application_method, instructions) values
                    (1, 0, 1, 'A', 'FERTILIZER', 2, 'KG', 100, 'SPRAY', null),
                    (1, 1, 2, 'B', 'FUNGICIDE', 100, 'ML', 100, 'SPRAY', null),
                    (1, 2, 1, 'A', 'FERTILIZER', 5, 'KG', null, null, 'Near the roots');
                """).update();

        Flyway.configure().dataSource(database).load().migrate();

        assertThat(jdbc.sql("""
                select s.position || ' ' || s.spray_date || ' ' || coalesce(s.water_litres::text, '-') || ' '
                       || coalesce(s.dose_litres::text, '-') || ' ' || coalesce(s.instructions, '-') || ' '
                       || string_agg(p.product_name || p.dose, ',' order by p.position)
                from sprays s join spray_products p on p.spray_id = s.id group by s.id order by s.position
                """).query(String.class).list()).containsExactly(
                "0 2026-11-01 100.00 100.00 - A2.000,B100.000",
                "2 2026-11-01 - - Near the roots A5.000");
        assertThat(jdbc.sql("select label from plot_labels order by plot_id").query(String.class).list())
                .containsExactly("Grapes 1", "Grapes 1", "Onion", "Grapes 2");
        assertThat(jdbc.sql("select varieties::text from crops order by id").query(String.class).list())
                .containsExactly("{Thompson,Sonaka,RK,SSN}", "{}");
    }
}
