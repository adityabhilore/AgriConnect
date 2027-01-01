package com.agriconnect;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Plots with days, day-wise sprays and planning visits. */
class SprayPlanTest extends ApiTestBase {

    String consultant;
    long village;
    long grapes;
    long product;

    @BeforeEach
    void setUp() {
        consultant = newConsultant();
        village = newVillage(consultant, "Kotamgaon");
        grapes = newCrop(consultant, "Grapes", 10000);
        product = newProduct(consultant, "Mancozeb", "FUNGICIDE");
    }

    String grapePlot(String variety, LocalDate cut) {
        return """
                {"cropId":%d,"areaAcres":1,"variety":"%s","cycleStart":"%s"}""".formatted(grapes, variety, cut);
    }

    String visit(long farmerId, long plotId, LocalDate date, LocalDate cut, String more, String... sprays) {
        return """
                {"farmerId":%d,"plotId":%d,"visitDate":"%s","cycleStart":"%s","farmCondition":"GOOD",%s"sprays":[%s]}"""
                .formatted(farmerId, plotId, date, cut, more, String.join(",", sprays));
    }

    String spray(LocalDate date) {
        return sprayJson(date, "\"waterLitres\":400,", dose(product, 250, "GRAM"));
    }

    @Test
    void plotsOfTheSameCropAreNumbered() {
        Response farmer = ok(post("/api/farmers", consultant, farmerJson("Ramesh", newMobile(), village,
                grapePlot("Sonaka", TODAY), grapePlot(" sonaka ", TODAY))));
        String plots = "/api/farmers/" + farmer.id() + "/plots";
        assertThat(farmer.<List<String>>get("$.plots[*].label")).containsExactly("Grapes 1", "Grapes 2");
        assertThat(farmer.<List<String>>get("$.plots[*].variety")).containsExactly("Sonaka", "Sonaka");
        assertThat(get("/api/crops", consultant).<List<String>>get("$[0].varieties")).containsExactly("Sonaka");

        assertThat(post(plots, consultant, "{\"cropId\":%d,\"areaAcres\":1,\"plotNumber\":2}".formatted(grapes)).status())
                .isEqualTo(409);
        Response left = ok(delete(plots + "/" + farmer.<Integer>get("$.plots[0].id"), consultant));
        assertThat(left.<List<String>>get("$.plots[*].label")).containsExactly("Grapes 2");
        Response again = ok(post(plots, consultant, plot(grapes, 1)));
        assertThat(again.<List<String>>get("$.plots[*].label")).containsExactly("Grapes 2", "Grapes 1");
    }

    @Test
    void farmerSeesEachDaysSprayAndMarksIt() {
        LocalDate cut = TODAY.minusDays(25);
        String mobile = newMobile();
        Response farmer = ok(post("/api/farmers", consultant,
                farmerJson("Suresh", mobile, village, grapePlot("Sonaka", cut))));
        long plotId = farmer.<Integer>get("$.plots[0].id");
        Response visit = ok(post("/api/visits", consultant,
                visit(farmer.id(), plotId, TODAY, cut, "", spray(TODAY), spray(TODAY.plusDays(3)))));
        assertThat(visit.<Integer>get("$.day")).isEqualTo(26); // the day of the cut is day 1
        assertThat(visit.<List<Integer>>get("$.sprays[*].day")).containsExactly(26, 29);
        assertThat(get("/api/dashboard", consultant).number("$.spraysToday")).isEqualTo(1);

        String token = loginToken(mobile, PASSWORD);
        Response list = ok(get("/api/me/sprays", token));
        assertThat(list.<String>get("$[0].variety")).isEqualTo("Sonaka");
        assertThat(list.number("$[0].products[0].total")).isEqualTo(500);
        int today = list.get("$[0].id");
        int later = list.get("$[1].id");
        assertThat(put("/api/me/sprays/" + later + "/done", token, "{\"done\":true}").status()).isEqualTo(400);
        ok(put("/api/me/sprays/" + today + "/done", token, "{\"done\":true}"));
        assertThat(get("/api/farmers/" + farmer.id() + "/sprays", consultant).<String>get("$[0].doneOn"))
                .isEqualTo(TODAY.toString());

        // Changing the visit keeps the farmer's mark
        String kept = spray(TODAY).replaceFirst("\\{", "{\"id\":" + today + ",");
        Response edited = ok(put("/api/visits/" + visit.id(), consultant,
                visit(farmer.id(), plotId, TODAY, cut, "\"problems\":\"Mildew\",", kept, spray(TODAY.plusDays(5)))));
        assertThat(edited.<Integer>get("$.sprays[0].id")).isEqualTo(today);
        assertThat(edited.<String>get("$.sprays[0].doneOn")).isEqualTo(TODAY.toString());
        assertThat(edited.<List<Integer>>get("$.sprays[*].day")).containsExactly(26, 31);
    }

    @Test
    void consultantCorrectsOnePastSprayAndTheFarmerSeesIt() {
        LocalDate cut = TODAY.minusDays(25);
        String mobile = newMobile();
        Response farmer = ok(post("/api/farmers", consultant,
                farmerJson("Suresh", mobile, village, grapePlot("Sonaka", cut))));
        ok(post("/api/visits", consultant, visit(farmer.id(), farmer.<Integer>get("$.plots[0].id"), TODAY.minusDays(8),
                cut, "\"problems\":\"Mildew\",", spray(TODAY.minusDays(6)), spray(TODAY.minusDays(3)))));
        String token = loginToken(mobile, PASSWORD);
        int first = ok(get("/api/me/sprays", token)).get("$[0].id");
        ok(put("/api/me/sprays/" + first + "/done", token, "{\"done\":true,\"on\":\"" + TODAY.minusDays(6) + "\"}"));

        long sulphur = newProduct(consultant, "Sulphur", "FUNGICIDE");
        String changed = sprayJson(TODAY.minusDays(5), "\"waterLitres\":600,\"instructions\":\"In the evening\",",
                dose(sulphur, 300, "GRAM"));
        Response saved = ok(put("/api/sprays/" + first, consultant, changed));
        assertThat(saved.<Integer>get("$.day")).isEqualTo(21);
        assertThat(saved.number("$.products[0].total")).isEqualTo(900);

        Response list = ok(get("/api/me/sprays", token));
        assertThat(list.<List<String>>get("$[*].products[*].productName")).containsExactly("Sulphur", "Mancozeb");
        assertThat(list.<String>get("$[0].instructions")).isEqualTo("In the evening");
        // the mark stays, but not from before the new day
        assertThat(list.<String>get("$[0].doneOn")).isEqualTo(TODAY.minusDays(5).toString());
        assertThat(ok(get("/api/visits?farmerId=" + farmer.id(), consultant)).<String>get("$.items[0].problems")).isEqualTo("Mildew");

        String path = "/api/sprays/" + first;
        assertThat(put(path, consultant, spray(TODAY.minusDays(9))).status()).isEqualTo(400); // before the visit
        assertThat(put(path, consultant, sprayJson(TODAY, "", "")).status()).isEqualTo(400); // without products
        assertThat(put(path, newConsultant(), changed).status()).isEqualTo(404);
        assertThat(put(path, token, changed).status()).isEqualTo(403);
        assertThat(ok(put(path, consultant, spray(TODAY.plusDays(2)))).<String>get("$.doneOn")).isNull();
    }

    @Test
    void aMarkSentLaterKeepsTheDayItWasMade() {
        LocalDate cut = TODAY.minusDays(25);
        String mobile = newMobile();
        Response farmer = ok(post("/api/farmers", consultant,
                farmerJson("Suresh", mobile, village, grapePlot("Sonaka", cut))));
        Response visit = ok(post("/api/visits", consultant, visit(farmer.id(), farmer.<Integer>get("$.plots[0].id"),
                TODAY.minusDays(5), cut, "", spray(TODAY.minusDays(3)))));
        String path = "/api/me/sprays/" + visit.<Integer>get("$.sprays[0].id") + "/done";
        String token = loginToken(mobile, PASSWORD);

        // the day of the tap; a phone clock that is ahead; one that is behind; an app that sends no day
        LocalDate[][] tapAndSaved = { { TODAY.minusDays(2), TODAY.minusDays(2) }, { TODAY.plusDays(9), TODAY },
                { TODAY.minusDays(30), TODAY.minusDays(3) }, { null, TODAY } };
        for (LocalDate[] days : tapAndSaved) {
            ok(put(path, token, "{\"done\":false}"));
            String on = days[0] == null ? "null" : "\"" + days[0] + "\"";
            assertThat(ok(put(path, token, "{\"done\":true,\"on\":" + on + "}")).<String>get("$.doneOn"))
                    .isEqualTo(days[1].toString());
        }
    }

    @Test
    void farmerSeesThePlotsOwnNameAndItsDripFertilizerWithTheNote() {
        String mobile = newMobile();
        Response farmer = ok(post("/api/farmers", consultant, farmerJson("Aditya", mobile, village,
                """
                {"cropId":%d,"areaAcres":1,"name":"Near the well"}""".formatted(grapes))));
        String drip = sprayJson(TODAY.plusDays(2),
                "\"applicationMethod\":\"DRIP\",\"instructions\":\"Give with the evening water\",", dose(product, 5, "KG"));
        ok(post("/api/visits", consultant, visit(farmer.id(), farmer.<Integer>get("$.plots[0].id"), TODAY, TODAY, "",
                spray(TODAY), drip)));

        Response list = ok(get("/api/me/sprays", loginToken(mobile, PASSWORD)));
        assertThat(list.<List<String>>get("$[*].plotName")).containsExactly("Near the well", "Near the well");
        assertThat(list.<String>get("$[1].applicationMethod")).isEqualTo("DRIP");
        assertThat(list.<String>get("$[1].instructions")).isEqualTo("Give with the evening water");
        assertThat(list.number("$[1].products[0].total")).isEqualTo(5);
    }

    @Test
    void nextVisitCanCallOffEarlierSprays() {
        LocalDate cut = TODAY.minusDays(40);
        String mobile = newMobile();
        Response farmer = ok(post("/api/farmers", consultant,
                farmerJson("Mahesh", mobile, village, grapePlot("RK", cut))));
        long plotId = farmer.<Integer>get("$.plots[0].id");
        Response first = ok(post("/api/visits", consultant,
                visit(farmer.id(), plotId, TODAY.minusDays(5), cut, "", spray(TODAY.plusDays(1)), spray(TODAY.plusDays(2)))));
        int stopped = first.get("$.sprays[0].id");
        String stop = "\"stopSprayIds\":[" + stopped + "],";
        Response second = ok(post("/api/visits", consultant,
                visit(farmer.id(), plotId, TODAY, cut, stop, spray(TODAY.plusDays(3)))));

        String token = loginToken(mobile, PASSWORD);
        assertThat(get("/api/me/sprays", token).<List<Integer>>get("$[*].day")).containsExactly(43, 44);
        assertThat(get("/api/me/visits/" + first.id(), token).<List<?>>get("$.sprays")).hasSize(1);
        assertThat(get("/api/farmers/" + farmer.id() + "/sprays", consultant).<List<?>>get("$")).hasSize(3);

        assertThat(delete("/api/visits/" + second.id(), consultant).status()).isEqualTo(204);
        assertThat(get("/api/me/sprays", token).<List<Integer>>get("$[*].day")).containsExactly(42, 43);
    }

    @Test
    void aNewPruningDateKeepsTheOldSeasonsDays() {
        LocalDate oldCut = TODAY.minusDays(200);
        Response farmer = ok(post("/api/farmers", consultant,
                farmerJson("Ganesh", newMobile(), village, grapePlot("SSN", oldCut))));
        long plotId = farmer.<Integer>get("$.plots[0].id");
        long old = ok(post("/api/visits", consultant,
                visit(farmer.id(), plotId, TODAY.minusDays(100), oldCut, "", spray(TODAY.minusDays(99))))).id();
        long recent = ok(post("/api/visits", consultant,
                visit(farmer.id(), plotId, TODAY.minusDays(3), oldCut, ""))).id();

        LocalDate newCut = TODAY.minusDays(10);
        ok(post("/api/visits", consultant, visit(farmer.id(), plotId, TODAY, newCut, "")));

        assertThat(get("/api/farmers/" + farmer.id(), consultant).<String>get("$.plots[0].cycleStart"))
                .isEqualTo(newCut.toString());
        assertThat(get("/api/visits/" + old, consultant).<Integer>get("$.sprays[0].day")).isEqualTo(102);
        assertThat(get("/api/visits/" + recent, consultant).<Integer>get("$.day")).isEqualTo(8);

        // Correcting an old visit does not turn the plot back to the old season
        ok(put("/api/visits/" + old, consultant,
                visit(farmer.id(), plotId, TODAY.minusDays(100), oldCut.plusDays(1), "")));
        assertThat(get("/api/farmers/" + farmer.id(), consultant).<String>get("$.plots[0].cycleStart"))
                .isEqualTo(newCut.toString());
    }

    @Test
    void visitsArePlannedForChosenFarmers() {
        long first = ok(post("/api/farmers", consultant, farmerJson("A", newMobile(), village, plot(grapes, 1)))).id();
        long second = ok(post("/api/farmers", consultant, farmerJson("B", newMobile(), village, plot(grapes, 1)))).id();
        LocalDate day = TODAY.plusDays(4);
        assertThat(plan(day, first, second).status()).isEqualTo(204);
        assertThat(nextVisits()).containsExactly(day.toString(), day.toString());

        assertThat(plan(day.plusDays(2), second).status()).isEqualTo(204);
        assertThat(nextVisits()).containsExactly(day.toString(), day.plusDays(2).toString());

        assertThat(plan(TODAY.minusDays(1), first).status()).isEqualTo(400);
        assertThat(plan(day.plusDays(9), first, 999999999).status()).isEqualTo(404);
        assertThat(nextVisits()).containsExactly(day.toString(), day.plusDays(2).toString());

        // A later correction of the visit keeps the date chosen while planning
        long visit = ok(post("/api/visits", consultant, visitJson(first, TODAY, ""))).id();
        ok(plan(day, first));
        ok(put("/api/visits/" + visit, consultant, visitJson(first, TODAY, "").replace("Healthy", "Very healthy")));
        assertThat(nextVisits()).containsExactly(day.toString(), day.plusDays(2).toString());
    }

    @Test
    void aVisitCanHaveATime() {
        String mobile = newMobile();
        long aditya = ok(post("/api/farmers", consultant, farmerJson("Aditya", mobile, village, plot(grapes, 1)))).id();
        long balu = ok(post("/api/farmers", consultant, farmerJson("Balu", newMobile(), village, plot(grapes, 1)))).id();
        long chetan = ok(post("/api/farmers", consultant, farmerJson("Chetan", newMobile(), village, plot(grapes, 1)))).id();
        LocalDate day = TODAY.plusDays(2);
        ok(planAt(day, List.of(aditya, balu, chetan),
                time(chetan, "09:30", null), time(aditya, "11:00", "11:30")));

        // The day is listed by time; a farmer without a time comes last
        Response list = ok(get("/api/schedule?days=300", consultant));
        assertThat(list.<List<String>>get("$[*].fullName")).containsExactly("Chetan", "Aditya", "Balu");
        assertThat(list.<List<String>>get("$[*].nextVisitFrom")).containsExactly("09:30:00", "11:00:00", null);
        assertThat(list.<List<String>>get("$[*].nextVisitTo")).containsExactly(null, "11:30:00", null);
        String token = loginToken(mobile, PASSWORD);
        assertThat(get("/api/me/profile", token).<String>get("$.nextVisitFrom")).isEqualTo("11:00:00");

        assertThat(planAt(day, List.of(aditya), time(aditya, "11:30", "11:00")).status()).isEqualTo(400);
        assertThat(planAt(day, List.of(aditya), time(balu, "10:00", null)).status()).isEqualTo(400);

        // Moved without a time: the old time does not stay
        ok(plan(day.plusDays(1), aditya));
        assertThat(get("/api/farmers/" + aditya, consultant).<String>get("$.nextVisitFrom")).isNull();

        // Chosen while recording a visit, and kept when only a note is corrected
        String next = "\"nextVisitDate\":\"" + TODAY.plusDays(9) + "\",\"nextVisitFrom\":\"16:00\",";
        String body = visitJson(aditya, TODAY, "").replace("\"sprays\"", next + "\"sprays\"");
        Response visit = ok(post("/api/visits", consultant, body));
        assertThat(visit.<String>get("$.nextVisitFrom")).isEqualTo("16:00:00");
        assertThat(get("/api/farmers/" + aditya, consultant).<String>get("$.nextVisitFrom")).isEqualTo("16:00:00");
        ok(planAt(day, List.of(aditya), time(aditya, "08:00", null)));
        ok(put("/api/visits/" + visit.id(), consultant, body.replace("Healthy", "Very healthy")));
        assertThat(get("/api/farmers/" + aditya, consultant).<String>get("$.nextVisitFrom")).isEqualTo("08:00:00");
        assertThat(post("/api/visits", consultant, body.replace("nextVisitFrom", "nextVisitTo")).status()).isEqualTo(400);
    }

    @Test
    void aVisitCanLeaveTheNextOneOpen() {
        String mobile = newMobile();
        long farmer = ok(post("/api/farmers", consultant, farmerJson("A", mobile, village, plot(grapes, 1)))).id();
        String open = "\"nextVisitDate\":null,";
        String body = visitJson(farmer, TODAY, "").replaceFirst("\"nextVisitDate\":\"[^\"]*\",", open);
        String yesterday = body.replace("\"visitDate\":\"" + TODAY, "\"visitDate\":\"" + TODAY.minusDays(1));

        // Due today. A visit of yesterday that is put on record does not change that, the one of today does
        ok(post("/api/visits", consultant, yesterday));
        assertThat(nextVisits()).containsExactly(TODAY.toString());
        Response visit = ok(post("/api/visits", consultant, body));
        assertThat(visit.<String>get("$.nextVisitDate")).isNull();
        assertThat(nextVisits()).containsExactly((String) null);
        assertThat(get("/api/schedule?days=0", consultant).<List<String>>get("$[*].status")).containsExactly("UNPLANNED");
        assertThat(get("/api/dashboard", consultant).number("$.overdueVisits")).isZero();
        String token = loginToken(mobile, PASSWORD);
        assertThat(get("/api/me/profile", token).<String>get("$.nextVisitDate")).isNull();
        assertThat(get("/api/me/messages", token).<String>get("$[0].nextVisitDate")).isNull();

        // Planned later. Neither a correction nor another visit before that day takes it away
        LocalDate day = TODAY.plusDays(6);
        ok(plan(day, farmer));
        ok(put("/api/visits/" + visit.id(), consultant, body.replace("Healthy", "Very healthy")));
        long extra = ok(post("/api/visits", consultant, body.replace("Healthy", "Less healthy"))).id();
        assertThat(nextVisits()).containsExactly(day.toString());
        assertThat(delete("/api/visits/" + extra, consultant).status()).isEqualTo(204);
        assertThat(nextVisits()).containsExactly(day.toString());

        // A day that the visit itself had planned goes away with it
        String dated = body.replace(open, "\"nextVisitDate\":\"" + TODAY.plusDays(3) + "\",\"nextVisitFrom\":\"10:00\",");
        ok(put("/api/visits/" + visit.id(), consultant, dated));
        assertThat(nextVisits()).containsExactly(TODAY.plusDays(3).toString());
        Response opened = ok(put("/api/visits/" + visit.id(), consultant, dated.replaceFirst("\"nextVisitDate\":\"[^\"]*\",", open)));
        assertThat(opened.<String>get("$.nextVisitFrom")).isNull();
        assertThat(nextVisits()).containsExactly((String) null);

        // And the farmer's own page can leave it open too
        ok(put("/api/farmers/" + farmer, consultant, """
                {"fullName":"A","mobile":"%s","villageId":%d,"visitIntervalDays":10,"active":true}"""
                .formatted(mobile, village)));
        assertThat(nextVisits()).containsExactly((String) null);
    }

    static String time(long farmer, String from, String to) {
        return "{\"farmerId\":" + farmer + ",\"from\":\"" + from + "\""
                + (to == null ? "" : ",\"to\":\"" + to + "\"") + "}";
    }

    Response planAt(LocalDate date, List<Long> farmers, String... times) {
        return post("/api/schedule", consultant, "{\"date\":\"" + date + "\",\"farmerIds\":" + farmers
                + ",\"times\":[" + String.join(",", times) + "]}");
    }

    @Test
    void ppmIsAStrengthAndDoesNotGrowWithTheWater() {
        ok(post("/api/products", consultant,
                "{\"name\":\"GA3\",\"type\":\"GROWTH_REGULATOR\",\"defaultUnit\":\"PPM\"}"));
        long farmer = ok(post("/api/farmers", consultant, farmerJson("A", newMobile(), village, plot(grapes, 1)))).id();
        Response visit = ok(post("/api/visits", consultant, visitJson(farmer, TODAY,
                sprayJson(TODAY, "\"waterLitres\":600,", dose(product, 40, "PPM"), dose(product, 500, "GRAM")))));
        assertThat(visit.number("$.sprays[0].products[0].total")).isEqualTo(40);
        assertThat(visit.number("$.sprays[0].products[1].total")).isEqualTo(1500);
    }

    Response plan(LocalDate date, long... farmers) {
        String ids = java.util.Arrays.toString(farmers);
        return post("/api/schedule", consultant, "{\"date\":\"" + date + "\",\"farmerIds\":" + ids + "}");
    }

    List<String> nextVisits() {
        return ok(get("/api/schedule?days=300", consultant)).get("$[*].nextVisitDate");
    }

    @Test
    void productCategoriesCanBeTyped() {
        newProduct(consultant, "Silicon", "Plant Booster");
        newProduct(consultant, "Humic", " plant  booster ");
        newProduct(consultant, "GA3", "growth regulator");
        assertThat(get("/api/products", consultant).<List<String>>get("$[*].type"))
                .containsExactly("GROWTH_REGULATOR", "Plant Booster", "FUNGICIDE", "Plant Booster");
    }

    @Test
    void firstPaymentAndItsPhotoAreSavedWithTheFarmer() {
        String png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
        String body = farmerJson("Paid", newMobile(), village, plot(grapes, 1));
        String payment = paymentJson(4000).replace("}", ",\"photo\":\"" + png + "\"}");
        Response farmer = ok(post("/api/farmers", consultant,
                body.substring(0, body.length() - 1) + ",\"firstPayment\":" + payment + "}"));
        assertThat(farmer.number("$.balance.outstanding")).isEqualTo(6000);

        String farmerUrl = "/api/farmers/" + farmer.id();
        Response account = ok(get(farmerUrl + "/account", consultant));
        assertThat(account.<Boolean>get("$.payments[0].hasPhoto")).isTrue();
        assertThat(get(farmerUrl + "/payments/" + account.<Integer>get("$.payments[0].id") + "/photo", consultant).status())
                .isEqualTo(200);

        String fake = paymentJson(1).replace("}", ",\"photo\":\"PGh0bWw+\"}");
        assertThat(post(farmerUrl + "/payments", consultant, fake).status()).isEqualTo(400);

        // Too much money: nothing is saved, so the same mobile number can be used again
        String mobile = newMobile();
        String tooMuch = farmerJson("Rich", mobile, village, plot(grapes, 1));
        assertThat(post("/api/farmers", consultant, tooMuch.substring(0, tooMuch.length() - 1)
                + ",\"firstPayment\":" + paymentJson(10001) + "}").status()).isEqualTo(400);
        ok(post("/api/farmers", consultant, tooMuch));
    }
}
