package com.agriconnect;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.jayway.jsonpath.JsonPath;

class AccessControlTest extends ApiTestBase {

    @Test
    void apiNeedsAValidLogin() {
        assertThat(get("/api/farmers", null).status()).isEqualTo(401);
        assertThat(get("/api/farmers", "not-a-token").status()).isEqualTo(401);
        assertThat(login("9999999999", "whatever").status()).isEqualTo(401);
    }

    @Test
    void consultantsCannotReachEachOthersData() {
        String first = newConsultant();
        String second = newConsultant();
        long village = newVillage(first, "Ozar");
        long crop = newCrop(first, "Tomato", 7000);
        long product = newProduct(first, "Urea", "FERTILIZER");
        long farmer = ok(post("/api/farmers", first, farmerJson("Own", newMobile(), village, plot(crop, 1)))).id();
        long visit = ok(post("/api/visits", first, visitJson(farmer, TODAY, ""))).id();

        assertThat(get("/api/farmers/" + farmer, second).status()).isEqualTo(404);
        assertThat(get("/api/farmers/" + farmer + "/account", second).status()).isEqualTo(404);
        assertThat(post("/api/farmers/" + farmer + "/payments", second, paymentJson(1)).status()).isEqualTo(404);
        assertThat(post("/api/farmers/" + farmer + "/reset-password", second, "{\"password\":\"hacked1\"}").status())
                .isEqualTo(404);
        assertThat(get("/api/visits/" + visit, second).status()).isEqualTo(404);
        assertThat(delete("/api/visits/" + visit, second).status()).isEqualTo(404);
        assertThat(post("/api/visits", second, visitJson(farmer, TODAY, "")).status()).isEqualTo(404);
        assertThat(put("/api/products/" + product, second, "{\"name\":\"X\",\"type\":\"OTHER\"}").status())
                .isEqualTo(404);
        assertThat(delete("/api/villages/" + village, second).status()).isEqualTo(404);
        assertThat(get("/api/farmers/" + farmer + "/sprays", second).status()).isEqualTo(404);
        assertThat(get("/api/farmers/" + farmer + "/payments/1/photo", second).status()).isEqualTo(404);
        assertThat(post("/api/schedule", second, "{\"date\":\"" + TODAY + "\",\"farmerIds\":[" + farmer + "]}").status())
                .isEqualTo(404);
        for (String list : List.of("/api/villages", "/api/crops", "/api/products", "/api/schedule", "/api/accounts")) {
            assertThat(get(list, second).<List<?>>get("$")).as(list).isEmpty();
        }
        assertThat(get("/api/visits", second).<List<?>>get("$.items")).isEmpty();
        assertThat(get("/api/dashboard", second).number("$.activeFarmers")).isZero();
    }

    @Test
    void farmersSeeOnlyTheirOwnRecords() {
        String consultant = newConsultant();
        long village = newVillage(consultant, "Ozar");
        String mobile = newMobile();
        ok(post("/api/farmers", consultant, farmerJson("Me", mobile, village)));
        long neighbour = ok(post("/api/farmers", consultant, farmerJson("Neighbour", newMobile(), village))).id();
        long urea = newProduct(consultant, "Urea", "FERTILIZER");
        Response neighbours = ok(post("/api/visits", consultant,
                visitJson(neighbour, TODAY, sprayJson(TODAY, "", dose(urea, 1, "KG")))));
        long visit = neighbours.id();
        String farmer = loginToken(mobile, PASSWORD);

        for (String url : List.of("/api/farmers", "/api/dashboard", "/api/accounts", "/api/visits/" + visit)) {
            assertThat(get(url, farmer).status()).as(url).isEqualTo(403);
        }
        assertThat(get("/api/me/visits/" + visit, farmer).status()).isEqualTo(404);
        assertThat(get("/api/me/visits", farmer).<List<?>>get("$.items")).isEmpty();
        assertThat(get("/api/me/sprays", farmer).<List<?>>get("$")).isEmpty();
        assertThat(put("/api/me/sprays/" + neighbours.<Integer>get("$.sprays[0].id") + "/done", farmer, "{\"done\":true}")
                .status()).isEqualTo(404);
        assertThat(post("/api/me/feedback", farmer, "{\"rating\":1,\"visitId\":" + visit + "}").status()).isEqualTo(404);
        assertThat(get("/api/me/profile", consultant).status()).isEqualTo(403);
    }

    @Test
    void farmersSeeTheNumberOnlyWhenTheirConsultantChoseOne() {
        String consultant = newConsultant();
        String mobile = newMobile();
        ok(post("/api/farmers", consultant, farmerJson("Me", mobile, newVillage(consultant, "Ozar"))));
        String farmer = loginToken(mobile, PASSWORD);

        assertThat(ok(get("/api/me/contact", farmer)).<String>get("$.name")).isEqualTo("Test Consultant");
        assertThat(get("/api/me/contact", farmer).<String>get("$.mobile")).isNull();
        assertThat(put("/api/contact", consultant, "{\"mobile\":\"12345\"}").status()).isEqualTo(400);
        assertThat(put("/api/contact", farmer, "{\"mobile\":\"9822000001\"}").status()).isEqualTo(403);

        ok(put("/api/contact", newConsultant(), "{\"mobile\":\"9822000002\"}"));
        ok(put("/api/contact", consultant, "{\"mobile\":\"9822000001\"}"));
        assertThat(get("/api/contact", consultant).<String>get("$.mobile")).isEqualTo("9822000001");
        assertThat(get("/api/me/contact", farmer).<String>get("$.mobile")).isEqualTo("9822000001");

        ok(put("/api/contact", consultant, "{\"mobile\":\"\"}"));
        assertThat(get("/api/me/contact", farmer).<String>get("$.mobile")).isNull();
    }

    @Test
    void changingOrResettingAPasswordCancelsOldLogins() {
        String consultant = newConsultant();
        long village = newVillage(consultant, "Ozar");
        String mobile = newMobile();
        long id = ok(post("/api/farmers", consultant, farmerJson("Me", mobile, village))).id();
        Response first = login(mobile, PASSWORD);
        assertThat(first.<Boolean>get("$.user.mustChangePassword")).isTrue();
        String oldToken = first.get("$.token");

        assertThat(post("/api/auth/change-password", oldToken,
                "{\"currentPassword\":\"wrong\",\"newPassword\":\"brandnew1\"}").status()).isEqualTo(400);
        Response changed = ok(post("/api/auth/change-password", oldToken,
                "{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"brandnew1\"}"));
        String newToken = changed.get("$.token");
        assertThat(changed.<Boolean>get("$.user.mustChangePassword")).isFalse();
        assertThat(get("/api/auth/me", oldToken).status()).isEqualTo(401);
        assertThat(get("/api/auth/me", newToken).status()).isEqualTo(200);

        assertThat(post("/api/farmers/" + id + "/reset-password", consultant, "{\"password\":\"again123\"}").status())
                .isEqualTo(204);
        assertThat(get("/api/auth/me", newToken).status()).isEqualTo(401);

        String token = loginToken(mobile, "again123");
        ok(put("/api/farmers/" + id, consultant, """
                {"fullName":"Me","mobile":"%s","villageId":%d,"visitIntervalDays":10,"nextVisitDate":"%s","active":false}"""
                .formatted(mobile, village, TODAY)));
        assertThat(get("/api/me/profile", token).status()).isEqualTo(401);
        assertThat(login(mobile, "again123").status()).isEqualTo(401);
    }

    @Test
    void farmersStayLoggedInLongerThanConsultants() {
        String consultant = newConsultant();
        String mobile = newMobile();
        ok(post("/api/farmers", consultant, farmerJson("Me", mobile, newVillage(consultant, "Ozar"))));
        String farmer = loginToken(mobile, PASSWORD);
        String afterNewPassword = ok(post("/api/auth/change-password", farmer,
                "{\"currentPassword\":\"" + PASSWORD + "\",\"newPassword\":\"brandnew1\"}")).get("$.token");

        assertThat(daysLeft(consultant)).isEqualTo(7);
        assertThat(daysLeft(farmer)).isEqualTo(90);
        assertThat(daysLeft(afterNewPassword)).isEqualTo(90);
    }

    /** Read from the token itself, because that is what the server checks later. */
    private static long daysLeft(String token) {
        String claims = new String(Base64.getUrlDecoder().decode(token.split("\\.")[1]), StandardCharsets.UTF_8);
        long expires = JsonPath.<Number>read(claims, "$.exp").longValue();
        return Math.round((expires - Instant.now().getEpochSecond()) / 86400.0);
    }

    @Test
    void repeatedWrongPasswordsAreBlocked() {
        String mobile = newMobile();
        for (int i = 0; i < 5; i++) {
            assertThat(login(mobile, "wrong").status()).isEqualTo(401);
        }
        assertThat(login(mobile, "wrong").status()).isEqualTo(429);
    }
}
