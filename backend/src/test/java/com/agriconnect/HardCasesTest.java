package com.agriconnect;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Collections;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Strange values, two people at the same moment, and things sent twice because of a bad connection. */
class HardCasesTest extends ApiTestBase {

    private String doctor;
    private long village;
    private long crop;
    private long product;

    @BeforeEach
    void setUp() {
        doctor = newConsultant();
        village = newVillage(doctor, "Pimpalgaon");
        crop = newCrop(doctor, "Grapes", 10_000);
        product = newProduct(doctor, "Sulphur", "Fungicide");
    }

    @Test
    void wronglyTypedYearsAreRefused() {
        long farmer = newFarmer(newMobile()).id();
        String visit = """
                {"farmerId":%d,"visitDate":"%s","farmCondition":"GOOD","nextVisitDate":"%s","sprays":[]}""";
        for (String next : List.of("+20260-12-30", "9999-12-31", "+9999999-01-01", "+999999999-12-31")) {
            Response refused = post("/api/visits", doctor, visit.formatted(farmer, TODAY, next));
            assertThat(refused.status()).as(next).isEqualTo(400);
            assertThat(refused.<String>get("$.errors.nextVisitDate")).contains("year");
        }
        assertThat(post("/api/visits", doctor, visit.formatted(farmer, "0026-12-30", TODAY)).status()).isEqualTo(400);
        assertThat(post(payments(farmer), doctor, """
                {"amount":5,"paidOn":"0026-01-01","method":"CASH"}""").status()).isEqualTo(400);
        assertThat(post("/api/farmers/" + farmer + "/plots", doctor, """
                {"cropId":%d,"areaAcres":1,"startDate":"+999999999-12-31"}""".formatted(crop)).status()).isEqualTo(400);
    }

    @Test
    void valuesTheDatabaseCannotStoreAreExplained() {
        Response farmer = newFarmer(newMobile());
        long plot = ((Number) farmer.get("$.plots[0].id")).longValue();
        assertExplained(post("/api/villages", doctor, """
                {"name":"Pimpal\\u0000gaon"}"""));
        assertExplained(get("/api/visits?from=+9999999-01-01", doctor));
        assertExplained(put("/api/farmers/" + farmer.id() + "/plots/" + plot, doctor, """
                {"areaAcres":99999.999,"feePerAcre":9999999.99,"plotNumber":1}"""));
        assertExplained(login("\\u0000", PASSWORD));
    }

    @Test
    void aFarmerHasAtMost99PlotsOfOneCrop() {
        String[] fifty = IntStream.range(0, 50).mapToObj(i -> plot(crop, 1)).toArray(String[]::new);
        long farmer = ok(post("/api/farmers", doctor, farmerJson("Big Farmer", newMobile(), village, fifty))).id();
        for (int i = 0; i < 49; i++) {
            ok(post("/api/farmers/" + farmer + "/plots", doctor, plot(crop, 1)));
        }
        Response refused = post("/api/farmers/" + farmer + "/plots", doctor, plot(crop, 1));
        assertThat(refused.status()).isEqualTo(400);
        assertThat(refused.<String>get("$.detail")).contains("99 plots of Grapes");
    }

    @Test
    void theSamePaymentSentAgainIsNotSavedTwice() {
        long farmer = newFarmer(newMobile()).id();
        long first = ((Number) ok(post(payments(farmer), doctor, paymentJson(500))).get("$.payments[0].id")).longValue();
        assertThat(post(payments(farmer), doctor, paymentJson(500)).status()).isEqualTo(409);
        ok(post(payments(farmer), doctor, """
                {"amount":500,"paidOn":"%s","method":"UPI","note":"Second time today"}""".formatted(TODAY)));
        assertThat(get("/api/farmers/" + farmer + "/account", doctor).number("$.balance.paid")).isEqualTo(1000);

        // One that was cancelled may be entered again
        ok(post(payments(farmer) + "/" + first + "/void", doctor, """
                {"reason":"Wrong date"}"""));
        ok(post(payments(farmer), doctor, paymentJson(500)));
    }

    @Test
    void theSameVisitAndOpinionSentAgainAreNotSavedTwice() {
        String mobile = newMobile();
        long farmer = newFarmer(mobile).id();
        String spray = sprayJson(TODAY, "", dose(product, 2, "KG"));
        ok(post("/api/visits", doctor, visitJson(farmer, TODAY, spray)));
        assertThat(post("/api/visits", doctor, visitJson(farmer, TODAY, spray)).status()).isEqualTo(409);
        ok(post("/api/visits", doctor, visitJson(farmer, TODAY, spray + "," + spray)));
        // The doctor saves a spray and right after it a drip fertilizer: these are two, also with the same product
        String drip = sprayJson(TODAY, "\"applicationMethod\":\"DRIP\",", dose(product, 2, "KG"));
        ok(post("/api/visits", doctor, visitJson(farmer, TODAY, drip)));
        assertThat(post("/api/visits", doctor, visitJson(farmer, TODAY, drip)).status()).isEqualTo(409);
        ok(post("/api/visits", doctor, visitJson(farmer, TODAY, sprayJson(TODAY, "", dose(product, 3, "KG")))));

        String phone = loginToken(mobile, PASSWORD);
        String good = """
                {"rating":5,"comment":"Good"}""";
        long opinion = ok(post("/api/me/feedback", phone, good)).id();
        assertThat(ok(post("/api/me/feedback", phone, good)).id()).isEqualTo(opinion);
        ok(post("/api/me/feedback", phone, """
                {"rating":4,"comment":"Good"}"""));
        assertThat(get("/api/me/feedback", phone).number("$.totalItems")).isEqualTo(2);

        String fast = """
                {"rating":3,"comment":"Five fast taps"}""";
        atOnce(Collections.nCopies(5, () -> post("/api/me/feedback", phone, fast).status()));
        assertThat(get("/api/me/feedback", phone).number("$.totalItems")).isEqualTo(3);
    }

    @Test
    void twoPeopleAtTheSameMomentGetAClearAnswer() {
        long one = newFarmer(newMobile()).id();
        long two = newFarmer(newMobile()).id();
        String change = """
                {"fullName":"A","mobile":"%s","villageId":%d,"visitIntervalDays":5,"nextVisitDate":"%s","active":true}"""
                .formatted(newMobile(), village, TODAY);
        assertThat(atOnce(List.of(() -> put("/api/farmers/" + one, doctor, change).status(),
                () -> put("/api/farmers/" + two, doctor, change).status()))).containsExactlyInAnyOrder(200, 409);

        String json = visitJson(one, TODAY, sprayJson(TODAY, "", dose(product, 2, "KG")));
        long visit = ok(post("/api/visits", doctor, json)).id();
        Callable<Integer> remove = () -> delete("/api/visits/" + visit, doctor).status();
        Callable<Integer> edit = () -> put("/api/visits/" + visit, doctor, json).status();
        List<Integer> answers = atOnce(List.of(remove, edit, remove, edit, remove));
        assertThat(answers).containsOnlyOnce(204);
        assertThat(answers).isSubsetOf(200, 204, 404);
    }

    @Test
    void manyGuessesInTheSameMomentAreStopped() {
        String mobile = newMobile();
        newFarmer(mobile);
        List<Integer> answers = atOnce(IntStream.range(0, 30)
                .<Callable<Integer>>mapToObj(i -> () -> login(mobile, "guess" + i).status()).toList());
        assertThat(answers).filteredOn(status -> status == 401).hasSize(5);
        assertThat(login(mobile, PASSWORD).status()).isEqualTo(429);
    }

    private Response newFarmer(String mobile) {
        return ok(post("/api/farmers", doctor, farmerJson("Farmer", mobile, village, plot(crop, 2))));
    }

    private static String payments(long farmer) {
        return "/api/farmers/" + farmer + "/payments";
    }

    private static void assertExplained(Response response) {
        assertThat(response.status()).as(response.body()).isEqualTo(400);
        assertThat(response.<String>get("$.detail")).contains("cannot be saved");
    }

    private static List<Integer> atOnce(List<Callable<Integer>> actions) {
        try (ExecutorService people = Executors.newFixedThreadPool(actions.size())) {
            return people.invokeAll(actions).stream().map(HardCasesTest::result).toList();
        } catch (InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }

    private static int result(Future<Integer> answer) {
        try {
            return answer.get();
        } catch (Exception e) {
            throw new AssertionError(e);
        }
    }
}
