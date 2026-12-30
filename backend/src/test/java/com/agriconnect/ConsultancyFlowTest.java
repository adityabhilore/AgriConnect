package com.agriconnect;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** The scenarios from the problem statement. */
class ConsultancyFlowTest extends ApiTestBase {

    String consultant;
    long village;
    long grapes;
    long onion;

    @BeforeEach
    void setUp() {
        consultant = newConsultant();
        village = newVillage(consultant, "Pimpalgaon");
        grapes = newCrop(consultant, "Grapes", 10000);
        onion = newCrop(consultant, "Onion", 8000);
    }

    Response newFarmer(String name, String... plots) {
        return ok(post("/api/farmers", consultant, farmerJson(name, newMobile(), village, plots)));
    }

    @Test
    void feeIsAcresTimesRateForEveryCrop() {
        Response farmer = newFarmer("Ramesh", plot(grapes, 2), plot(onion, 1));

        assertThat(farmer.number("$.balance.totalFee")).isEqualTo(28000);
        assertThat(farmer.number("$.plots[0].totalFee")).isEqualTo(20000);
        assertThat(farmer.number("$.plots[1].totalFee")).isEqualTo(8000);
        assertThat(farmer.<String>get("$.balance.status")).isEqualTo("PENDING");
    }

    @Test
    void installmentsReduceTheOutstandingAmount() {
        long id = newFarmer("Suresh", plot(grapes, 2)).id();
        String payments = "/api/farmers/" + id + "/payments";
        ok(post(payments, consultant, paymentJson(5000)));
        ok(post(payments, consultant, paymentJson(5000)));
        Response account = ok(post(payments, consultant, paymentJson(3000)));

        assertThat(account.number("$.balance.paid")).isEqualTo(13000);
        assertThat(account.number("$.balance.outstanding")).isEqualTo(7000);
        assertThat(account.<String>get("$.balance.status")).isEqualTo("PARTIAL");

        Response tooMuch = post(payments, consultant, paymentJson(7001));
        assertThat(tooMuch.status()).isEqualTo(400);
        assertThat(tooMuch.<String>get("$.detail")).contains("7000");

        Response paid = ok(post(payments, consultant, paymentJson(7000)));
        assertThat(paid.<String>get("$.balance.status")).isEqualTo("PAID");

        long lastPayment = paid.<Integer>get("$.payments[0].id");
        Response corrected = ok(post(payments + "/" + lastPayment + "/void", consultant, "{\"reason\":\"Typing mistake\"}"));
        assertThat(corrected.number("$.balance.outstanding")).isEqualTo(7000);
        assertThat(corrected.<List<?>>get("$.payments")).hasSize(4);
        assertThat(post(payments + "/" + lastPayment + "/void", consultant, "{\"reason\":\"Again\"}").status())
                .isEqualTo(409);

        assertThat(get("/api/accounts?status=PARTIAL&villageId=" + village, consultant)
                .<List<?>>get("$")).hasSize(1);
        assertThat(get("/api/accounts?status=PAID", consultant).<List<?>>get("$")).isEmpty();
        assertThat(get("/api/accounts", consultant).<List<String>>get("$[0].crops")).contains("Grapes");
        assertThat(get("/api/crops", consultant).<List<Integer>>get("$[?(@.name=='Grapes')].farmerCount"))
                .containsExactly(1);
    }

    @Test
    void changingACropFeeDoesNotChangeAgreedFeesUntilRenewal() {
        Response farmer = newFarmer("Mahesh", plot(grapes, 2));
        String plotUrl = "/api/farmers/" + farmer.id() + "/plots/" + farmer.<Integer>get("$.plots[0].id");
        ok(put("/api/crops/" + grapes, consultant, "{\"name\":\"Grapes\",\"feePerAcre\":12000}"));

        assertThat(get("/api/farmers/" + farmer.id(), consultant).number("$.balance.totalFee")).isEqualTo(20000);

        Response renewed = ok(post(plotUrl + "/renew", consultant, "{}"));
        assertThat(renewed.number("$.plots[0].feePerAcre")).isEqualTo(12000);
        assertThat(renewed.<String>get("$.plots[0].feeStartDate")).isEqualTo(TODAY.plusYears(1).toString());
        assertThat(renewed.number("$.balance.totalFee")).isEqualTo(44000);

        assertThat(post(plotUrl + "/renew", consultant, "{\"startDate\":\"" + TODAY + "\"}").status()).isEqualTo(400);
    }

    @Test
    void plotsCanBeCorrectedAndRemoved() {
        Response farmer = newFarmer("Ganesh", plot(grapes, 2), plot(onion, 1));
        String plots = "/api/farmers/" + farmer.id() + "/plots/";
        int grapePlot = farmer.get("$.plots[0].id");
        int onionPlot = farmer.get("$.plots[1].id");

        Response corrected = ok(put(plots + grapePlot, consultant, "{\"areaAcres\":1.5,\"feePerAcre\":9000,\"plotNumber\":1}"));
        assertThat(corrected.number("$.balance.totalFee")).isEqualTo(21500);

        Response feeKept = ok(delete(plots + grapePlot, consultant));
        assertThat(feeKept.<List<?>>get("$.plots")).hasSize(1);
        assertThat(feeKept.number("$.balance.totalFee")).isEqualTo(21500);

        Response feeCancelled = ok(delete(plots + onionPlot + "?cancelFee=true", consultant));
        assertThat(feeCancelled.number("$.balance.totalFee")).isEqualTo(13500);
    }

    @Test
    void visitWithSpraysReachesTheFarmer() {
        long calcium = newProduct(consultant, "Calcium Nitrate", "FERTILIZER");
        long fungicide = newProduct(consultant, "Fungicide X", "FUNGICIDE");
        String mobile = newMobile();
        long farmerId = ok(post("/api/farmers", consultant,
                farmerJson("Dinesh", mobile, village, plot(grapes, 2)))).id();
        String spray = sprayJson(TODAY, """
                "waterLitres":600,"applicationMethod":"SPRAY","instructions":"Morning only",""",
                dose(calcium, 500, "GRAM"), dose(fungicide, 0.25, "LITRE"));
        long visitId = ok(post("/api/visits", consultant, visitJson(farmerId, TODAY, spray))).id();
        ok(put("/api/products/" + calcium, consultant, "{\"name\":\"Renamed\",\"type\":\"FERTILIZER\"}"));

        String farmer = loginToken(mobile, PASSWORD);
        Response seen = ok(get("/api/me/visits", farmer));
        assertThat(seen.<List<String>>get("$.items[0].sprays[0].products[*].productName"))
                .containsExactly("Calcium Nitrate", "Fungicide X");
        // The dose is for 200 litres; 600 litres need three times as much
        assertThat(seen.number("$.items[0].sprays[0].doseLitres")).isEqualTo(200);
        assertThat(seen.number("$.items[0].sprays[0].products[0].dose")).isEqualTo(500);
        assertThat(seen.number("$.items[0].sprays[0].products[0].total")).isEqualTo(1500);
        assertThat(seen.number("$.items[0].sprays[0].products[1].total")).isEqualTo(0.75);
        assertThat(seen.<String>get("$.items[0].nextVisitDate")).isEqualTo(TODAY.plusDays(10).toString());
        assertThat(ok(get("/api/me/account", farmer)).number("$.balance.outstanding")).isEqualTo(20000);
        assertThat(ok(get("/api/me/profile", farmer)).number("$.plots[0].areaAcres")).isEqualTo(2);

        ok(post("/api/me/feedback", farmer, "{\"rating\":5,\"comment\":\"धन्यवाद\",\"visitId\":" + visitId + "}"));
        assertThat(ok(get("/api/feedback", consultant)).<String>get("$.items[0].comment")).isEqualTo("धन्यवाद");
        assertThat(post("/api/me/feedback", farmer, "{\"rating\":6}").status()).isEqualTo(400);
        ok(post("/api/me/feedback", farmer, "{\"rating\":4}"));
        Response summary = ok(get("/api/feedback/summary", consultant));
        assertThat(summary.number("$.average")).isEqualTo(4.5);
        assertThat(summary.<List<Integer>>get("$.counts")).containsExactly(0, 0, 0, 1, 1);
        assertThat(get("/api/feedback?rating=4", consultant).<List<?>>get("$.items")).hasSize(1);
        assertThat(ok(get("/api/feedback/summary", newConsultant())).<Integer>get("$.total")).isZero();

        // Editing replaces the sprays; a visit without any is fine, a spray without products is not
        Response edited = ok(put("/api/visits/" + visitId, consultant, visitJson(farmerId, TODAY, "")));
        assertThat(edited.<List<?>>get("$.sprays")).isEmpty();
        assertThat(get("/api/visits/" + visitId, consultant).<List<?>>get("$.sprays")).isEmpty();
        assertThat(put("/api/visits/" + visitId, consultant, visitJson(farmerId, TODAY, sprayJson(TODAY, ""))).status())
                .isEqualTo(400);
        assertThat(put("/api/visits/" + visitId, consultant,
                visitJson(farmerId, TODAY, sprayJson(TODAY.minusDays(1), "", dose(calcium, 1, "KG")))).status())
                .isEqualTo(400);
    }

    @Test
    void scheduleFollowsTheLatestVisit() {
        long farmerId = newFarmer("Rajesh", plot(grapes, 1)).id();
        String overdue = "/api/schedule?status=OVERDUE&villageId=" + village;
        assertThat(get("/api/schedule?status=TODAY", consultant).<List<?>>get("$")).hasSize(1);

        ok(post("/api/visits", consultant, visitJson(farmerId, TODAY.minusDays(14), "")));
        Response late = ok(get(overdue, consultant));
        assertThat(late.<Integer>get("$[0].daysOverdue")).isEqualTo(4);
        assertThat(late.<String>get("$[0].crops")).isEqualTo("Grapes");

        long latest = ok(post("/api/visits", consultant, visitJson(farmerId, TODAY, ""))).id();
        assertThat(get(overdue, consultant).<List<?>>get("$")).isEmpty();
        assertThat(get("/api/schedule?status=UPCOMING", consultant).<List<?>>get("$")).hasSize(1);

        // Entering an older visit afterwards must not move the schedule back
        ok(post("/api/visits", consultant, visitJson(farmerId, TODAY.minusDays(30), "")));
        assertThat(get(overdue, consultant).<List<?>>get("$")).isEmpty();

        assertThat(delete("/api/visits/" + latest, consultant).status()).isEqualTo(204);
        assertThat(get(overdue, consultant).<List<?>>get("$")).hasSize(1);

        assertThat(post("/api/visits", consultant, visitJson(farmerId, TODAY.plusDays(1), "")).status()).isEqualTo(400);
    }

    @Test
    void farmersAreFoundByVillageCropAndName() {
        long other = newVillage(consultant, "Ozar");
        newFarmer("Anil Patil", plot(grapes, 2));
        newFarmer("Sunil More", plot(onion, 3));
        ok(post("/api/farmers", consultant, farmerJson("Vijay Patil", newMobile(), other, plot(onion, 1))));

        assertThat(names("villageId=" + village)).containsExactly("Anil Patil", "Sunil More");
        assertThat(names("cropId=" + onion)).containsExactly("Sunil More", "Vijay Patil");
        assertThat(names("search=patil")).containsExactly("Anil Patil", "Vijay Patil");
        assertThat(names("search=patil&villageId=" + other)).containsExactly("Vijay Patil");
        assertThat(names("search=%25")).isEmpty();
        assertThat(get("/api/villages", consultant).<List<Integer>>get("$[*].farmerCount")).containsExactly(1, 2);
        assertThat(delete("/api/villages/" + other, consultant).status()).isEqualTo(409);
    }

    List<String> names(String query) {
        return ok(get("/api/farmers?" + query.replace("%25", "%"), consultant)).get("$.items[*].fullName");
    }

    @Test
    void dashboardAddsEverythingUp() {
        long first = newFarmer("A", plot(grapes, 2)).id();
        newFarmer("B", plot(onion, 1));
        ok(post("/api/farmers/" + first + "/payments", consultant, paymentJson(20000)));
        ok(post("/api/visits", consultant, visitJson(first, TODAY, "")));

        Response d = ok(get("/api/dashboard", consultant));
        assertThat(d.number("$.totalFarmers")).isEqualTo(2);
        assertThat(d.number("$.activeFarmers")).isEqualTo(2);
        assertThat(d.number("$.inactiveFarmers")).isZero();
        assertThat(d.number("$.totalAcres")).isEqualTo(3);
        assertThat(d.number("$.crops")).isEqualTo(2);
        assertThat(d.<List<String>>get("$.cropShares[*].name")).containsExactly("Grapes", "Onion");
        assertThat(d.number("$.villageShares[0].farmers")).isEqualTo(2);
        assertThat(d.number("$.received")).isEqualTo(20000);
        assertThat(get("/api/dashboard?from=" + TODAY.plusDays(1), consultant).number("$.received")).isZero();
        assertThat(get("/api/dashboard?to=" + TODAY, consultant).number("$.received")).isEqualTo(20000);
        assertThat(d.number("$.villages")).isEqualTo(1);
        assertThat(d.number("$.visitsDueToday")).isEqualTo(1);
        assertThat(d.number("$.visitsDoneThisMonth")).isEqualTo(1);
        assertThat(d.number("$.totalFee")).isEqualTo(28000);
        assertThat(d.number("$.totalOutstanding")).isEqualTo(8000);
        assertThat(d.number("$.farmersWithDues")).isEqualTo(1);
        assertThat(d.<Object>get("$.averageRating")).isNull();
    }

    @Test
    void numbersThatAreTakenAreKnownBeforeAnExcelFileIsAdded() {
        String mobile = newMobile();
        ok(post("/api/farmers", consultant, farmerJson("Ramesh", mobile, village)));
        String body = "{\"mobiles\":[\"%s\",\"%s\",\"\"]}".formatted(mobile, newMobile());

        assertThat(ok(post("/api/farmers/registered", consultant, body)).<List<String>>get("$"))
                .containsExactly(mobile);
        assertThat(ok(post("/api/farmers/registered", consultant, "{\"mobiles\":[]}")).<List<String>>get("$"))
                .isEmpty();
        assertThat(post("/api/farmers/registered", loginToken(mobile, PASSWORD), body).status()).isEqualTo(403);
    }

    @Test
    void badInputIsExplained() {
        Response invalid = post("/api/farmers", consultant, farmerJson("X", "12345", village, plot(grapes, -1)));
        assertThat(invalid.status()).isEqualTo(400);
        assertThat(invalid.<String>get("$.errors.mobile")).contains("10-digit");
        assertThat(invalid.body()).contains("plots[0].areaAcres");

        assertThat(post("/api/crops", consultant, "{\"name\":\" grapes \",\"feePerAcre\":1}").status()).isEqualTo(409);
        assertThat(get("/api/farmers?size=1000", consultant).status()).isEqualTo(400);
        assertThat(get("/api/schedule?status=NONSENSE", consultant).status()).isEqualTo(400);
        assertThat(get("/api/nothing-here", consultant).status()).isEqualTo(404);
    }
}
