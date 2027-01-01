package com.agriconnect;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** What the farmer is told when the consultant saves a visit, corrects one, or plans the next. */
class MessageTest extends ApiTestBase {

    private static final LocalDate NEXT = TODAY.plusDays(7);

    private String doctor;
    private String app;
    private long village;
    private long crop;
    private long product;
    private long farmer;

    @BeforeEach
    void setUp() {
        doctor = newConsultant();
        village = newVillage(doctor, "Pimpalgaon");
        crop = newCrop(doctor, "Grapes", 10_000);
        product = newProduct(doctor, "Sulphur", "Fungicide");
        String mobile = newMobile();
        farmer = newFarmer(mobile);
        app = loginToken(mobile, PASSWORD);
    }

    @Test
    void aNewVisitIsOneMessageWithTheNextDay() {
        assertThat(messages()).isEmpty();
        long visit = saveVisit(visit(TODAY, "Healthy", NEXT, sprayOn(TODAY, 2)));
        assertThat(messages()).hasSize(1);
        assertThat(messages().getFirst()).containsEntry("kind", "VISIT_NEW").containsEntry("visitId", (int) visit)
                .containsEntry("visitDate", TODAY.toString()).containsEntry("nextVisitDate", NEXT.toString())
                .containsEntry("nextVisitFrom", "11:00:00").containsEntry("nextVisitTo", "11:30:00")
                .containsEntry("read", false);
    }

    @Test
    void onlyARealCorrectionIsToldAndSeveralAreOneMessage() {
        long visit = saveVisit(visit(TODAY, "Healthy", NEXT, sprayOn(TODAY, 2)));
        readAll();
        ok(put("/api/visits/" + visit, doctor, visit(TODAY, "Healthy", NEXT, sprayOn(TODAY, 2))));
        assertThat(kinds()).containsExactly("VISIT_NEW");

        ok(put("/api/visits/" + visit, doctor, visit(TODAY, "Mildew", NEXT, sprayOn(TODAY, 2))));
        ok(put("/api/visits/" + visit, doctor, visit(TODAY, "Mildew", NEXT, sprayOn(TODAY, 3))));
        assertThat(kinds()).containsExactly("VISIT_CHANGED", "VISIT_NEW");
        assertThat(messages().getFirst()).containsEntry("nextVisitDate", null).containsEntry("read", false);

        // A plan that came with an unread correction is not lost by the next one
        ok(put("/api/visits/" + visit, doctor, visit(TODAY, "Mildew!", NEXT.plusDays(1), sprayOn(TODAY, 3))));
        ok(put("/api/visits/" + visit, doctor, visit(TODAY, "Mildew!!", NEXT.plusDays(1), sprayOn(TODAY, 3))));
        assertThat(kinds()).containsExactly("VISIT_CHANGED", "VISIT_NEW");
        assertThat(messages().getFirst()).containsEntry("nextVisitDate", NEXT.plusDays(1).toString());
    }

    @Test
    void aVisitNotOpenedYetStaysNewWhenItIsCorrected() {
        long visit = saveVisit(visit(TODAY, "Healthy", NEXT, ""));
        long first = id(0);
        ok(put("/api/visits/" + visit, doctor, visit(TODAY, "Mildew", NEXT, "")));
        assertThat(kinds()).containsExactly("VISIT_NEW");
        assertThat(id(0)).isGreaterThan(first); // so the app shows it again
        assertThat(messages().getFirst()).containsEntry("nextVisitDate", NEXT.toString());
    }

    @Test
    void onlyTheNextDayChangedIsAPlan() {
        long visit = saveVisit(visit(TODAY, "Healthy", NEXT, ""));
        ok(put("/api/visits/" + visit, doctor, visit(TODAY, "Healthy", NEXT.plusDays(2), "")));
        assertThat(kinds()).containsExactly("NEXT_VISIT", "VISIT_NEW");
        assertThat(messages().get(0)).containsEntry("nextVisitDate", NEXT.plusDays(2).toString());
        assertThat(messages().get(1)).containsEntry("nextVisitDate", null); // the old day is not shown any more
    }

    @Test
    void planningTellsEveryFarmerWhoseDayChanged() {
        String otherMobile = newMobile();
        long other = newFarmer(otherMobile);
        String otherApp = loginToken(otherMobile, PASSWORD);
        String plan = """
                {"date":"%s","farmerIds":[%d,%d],"times":[{"farmerId":%d,"from":"16:00"}]}""";
        ok(post("/api/schedule", doctor, plan.formatted(NEXT, farmer, other, farmer)));
        assertThat(messages().getFirst()).containsEntry("kind", "NEXT_VISIT").containsEntry("visitId", null)
                .containsEntry("nextVisitDate", NEXT.toString()).containsEntry("nextVisitFrom", "16:00:00");
        assertThat(messages(otherApp).getFirst()).containsEntry("nextVisitFrom", null);

        readAll();
        ok(post("/api/schedule", doctor, plan.formatted(NEXT, farmer, other, other)));
        assertThat(messages()).hasSize(2); // the time was taken away
        assertThat(messages(otherApp)).hasSize(1); // the unread one was replaced
        ok(post("/api/schedule", doctor, plan.formatted(NEXT, farmer, other, other)));
        assertThat(messages()).hasSize(2); // the same plan again is no news
    }

    @Test
    void theFarmerPageTellsANewDayToo() {
        String profile = """
                {"fullName":"%s","mobile":"%s","villageId":%d,"visitIntervalDays":10,"active":true,"nextVisitDate":"%s"}""";
        String mobile = newMobile();
        long id = newFarmer(mobile);
        String token = loginToken(mobile, PASSWORD);
        ok(put("/api/farmers/" + id, doctor, profile.formatted("New Name", mobile, village, TODAY)));
        assertThat(messages(token)).isEmpty();
        ok(put("/api/farmers/" + id, doctor, profile.formatted("New Name", mobile, village, NEXT)));
        assertThat(messages(token)).hasSize(1);
        ok(put("/api/farmers/" + id, doctor, profile.formatted("New Name", mobile, village, TODAY.minusDays(3))));
        assertThat(messages(token)).isEmpty(); // a day that has passed is no plan
    }

    @Test
    void oldVisitsPutOnRecordAreSilent() {
        saveVisit(visit(TODAY.minusDays(40), "Old", TODAY.minusDays(20), sprayOn(TODAY.minusDays(40), 1)));
        assertThat(messages()).isEmpty();
        saveVisit(visit(TODAY.minusDays(30), "Old", TODAY.minusDays(20), sprayOn(TODAY.plusDays(1), 1)));
        assertThat(kinds()).containsExactly("VISIT_NEW"); // there is still something to give
        assertThat(messages().getFirst()).containsEntry("nextVisitDate", null);
    }

    @Test
    void aCorrectedSprayIsToldUnlessItsDayHasPassed() {
        saveVisit(visit(TODAY.minusDays(3), "Healthy", NEXT,
                sprayOn(TODAY.minusDays(3), 1) + "," + sprayOn(TODAY.plusDays(1), 1)));
        readAll();
        List<Integer> sprays = get("/api/farmers/" + farmer + "/sprays", doctor).get("$[*].id");
        ok(put("/api/sprays/" + sprays.get(0), doctor, sprayOn(TODAY.minusDays(3), 5)));
        ok(put("/api/sprays/" + sprays.get(1), doctor, sprayOn(TODAY.plusDays(1), 1)));
        assertThat(kinds()).containsExactly("VISIT_NEW");
        ok(put("/api/sprays/" + sprays.get(1), doctor, sprayOn(TODAY.plusDays(1), 5)));
        assertThat(kinds()).containsExactly("VISIT_CHANGED", "VISIT_NEW");
    }

    @Test
    void aDeletedVisitTakesItsMessagesAlong() {
        long visit = saveVisit(visit(TODAY, "By mistake", NEXT, ""));
        ok(delete("/api/visits/" + visit, doctor));
        assertThat(messages()).isEmpty();
    }

    @Test
    void farmersReadOnlyTheirOwnMessages() {
        saveVisit(visit(TODAY, "Healthy", NEXT, ""));
        String mobile = newMobile();
        newFarmer(mobile);
        String stranger = loginToken(mobile, PASSWORD);
        assertThat(messages(stranger)).isEmpty();
        ok(put("/api/me/messages/read", stranger, "{\"ids\":[" + id(0) + "]}"));
        assertThat(messages().getFirst()).containsEntry("read", false);
        readAll();
        assertThat(messages().getFirst()).containsEntry("read", true);

        assertThat(get("/api/me/messages", doctor).status()).isEqualTo(403);
        assertThat(get("/api/me/messages", null).status()).isEqualTo(401);
        assertThat(put("/api/me/messages/read", app, "{\"ids\":[]}").status()).isEqualTo(400);
        assertThat(put("/api/me/messages/read", app, "{\"ids\":[null]}").status()).isEqualTo(400);
    }

    private long newFarmer(String mobile) {
        return ok(post("/api/farmers", doctor, farmerJson("Ramesh", mobile, village, plot(crop, 1)))).id();
    }

    private long saveVisit(String json) {
        return ok(post("/api/visits", doctor, json)).id();
    }

    private String visit(LocalDate date, String note, LocalDate next, String sprays) {
        return """
                {"farmerId":%d,"visitDate":"%s","farmCondition":"GOOD","observations":"%s","nextVisitDate":"%s",
                 "nextVisitFrom":"11:00","nextVisitTo":"11:30","sprays":[%s]}"""
                .formatted(farmer, date, note, next, sprays);
    }

    private String sprayOn(LocalDate date, double amount) {
        return sprayJson(date, "\"waterLitres\":400,", dose(product, amount, "KG"));
    }

    private List<Map<String, Object>> messages() {
        return messages(app);
    }

    private List<Map<String, Object>> messages(String token) {
        return ok(get("/api/me/messages", token)).get("$");
    }

    private List<Object> kinds() {
        return messages().stream().map(m -> m.get("kind")).toList();
    }

    private long id(int i) {
        return ((Number) messages().get(i).get("id")).longValue();
    }

    private void readAll() {
        String ids = messages().stream().map(m -> m.get("id").toString()).collect(Collectors.joining(","));
        ok(put("/api/me/messages/read", app, "{\"ids\":[" + ids + "]}"));
    }
}
