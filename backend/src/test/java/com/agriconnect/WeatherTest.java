package com.agriconnect;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.sun.net.httpserver.HttpServer;

/** The weather for the farmer. A small server on this computer stands in for WeatherAPI.com and answers in its way. */
class WeatherTest extends ApiTestBase {

    static final List<String> ASKED = new CopyOnWriteArrayList<>();
    static volatile boolean broken;
    static final String STUB = startStub();

    String consultant;
    long grapes;

    private static final String ANSWER = """
                    {"location":{"name":"Dindori","region":"Maharashtra","country":"India","lat":20.2,"lon":73.8,
                    "tz_id":"Asia/Kolkata","localtime":"2026-12-29 06:20"},
                    "current":{"last_updated":"2026-12-29 06:15","temp_c":18.4,"humidity":71,"wind_kph":3.2,"gust_kph":7.5,
                    "wind_degree":85,"wind_dir":"E","precip_mm":0.1,"condition":{"text":"Partly cloudy","code":1003}},
                    "forecast":{"forecastday":[{"date":"2026-12-29","day":{"mintemp_c":15.1,"maxtemp_c":29.8,
                    "maxwind_kph":14.4,"totalprecip_mm":0.4,"daily_chance_of_rain":60,"condition":{"code":1063}},
                    "hour":[{"time":"2026-12-29 06:00","temp_c":18.1,"humidity":78,"wind_kph":0.7,"gust_kph":1.4,
                    "wind_degree":360,"precip_mm":0.2,"condition":{"code":1183}},
                    {"time":"2026-12-29 07:00","temp_c":null,"humidity":80,"wind_kph":1.6,"chance_of_rain":10,
                    "condition":{"code":1000}}]}]}}""";

    private static String startStub() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.setExecutor(Executors.newCachedThreadPool(task -> {
                Thread thread = new Thread(task);
                thread.setDaemon(true);
                return thread;
            }));
            server.createContext("/", exchange -> {
                String query = URLDecoder.decode(exchange.getRequestURI().getRawQuery(), StandardCharsets.UTF_8);
                ASKED.add(query);
                byte[] body = ANSWER.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(broken ? 403 : 200, body.length);
                exchange.getResponseBody().write(body);
                exchange.close();
            });
            server.start();
            return "http://127.0.0.1:" + server.getAddress().getPort();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @BeforeEach
    void setUp() {
        broken = false;
        consultant = newConsultant();
        grapes = newCrop(consultant, "Grapes", 10000);
    }

    String farmerIn(String village, String taluka, String district) {
        long id = ok(post("/api/villages", consultant, """
                {"name":"%s","taluka":"%s","district":"%s"}""".formatted(village, taluka, district))).id();
        String mobile = newMobile();
        ok(post("/api/farmers", consultant, farmerJson("Ramesh", mobile, id, plot(grapes, 1))));
        ASKED.clear();
        return loginToken(mobile, PASSWORD);
    }

    static List<String> forecasts() {
        return ASKED.stream().filter(query -> query.contains("&days=")).toList();
    }

    @Test
    void usesTheVillageNearItsTalukaAndAsksOnce() {
        String farmer = farmerIn("Pimpalgaon", "Niphad", "Nashik");
        Response weather = ok(get("/api/me/weather", farmer));
        assertThat(weather.<String>get("$.place")).isEqualTo("Pimpalgaon");
        assertThat(forecasts()).singleElement().asString().contains("q=20.17,73.992", "key=test-key").doesNotContain("Ramesh");

        assertThat(weather.<String>get("$.now.time")).isEqualTo("2026-12-29T06:15");
        assertThat(weather.number("$.now.temperature")).isEqualTo(18.4);
        assertThat(weather.number("$.now.humidity")).isEqualTo(71);
        assertThat(weather.number("$.now.rain")).isEqualTo(0.1);
        assertThat(weather.number("$.now.wind")).isEqualTo(3.2);
        assertThat(weather.number("$.now.gust")).isEqualTo(7.5);
        assertThat(weather.number("$.now.direction")).isEqualTo(85);
        assertThat(weather.number("$.now.sky")).isEqualTo(2);
        // an hour without a temperature is left out, a missing chance of rain counts as none
        assertThat(weather.<List<Object>>get("$.hours")).hasSize(1);
        assertThat(weather.<String>get("$.hours[0].time")).isEqualTo("2026-12-29T06:00");
        assertThat(weather.number("$.hours[0].direction")).isZero();
        assertThat(weather.number("$.hours[0].rainChance")).isZero();
        assertThat(weather.number("$.hours[0].sky")).isEqualTo(61);
        assertThat(weather.<String>get("$.days[0].date")).isEqualTo("2026-12-29");
        assertThat(weather.number("$.days[0].high")).isEqualTo(29.8);
        assertThat(weather.number("$.days[0].rainChance")).isEqualTo(60);

        int before = ASKED.size();
        broken = true;
        assertThat(get("/api/me/weather", farmer).status()).isEqualTo(200);
        assertThat(ASKED).hasSize(before);
    }

    @Test
    void usesTheTalukaWhenTheVillageIsNotKnown() {
        Response weather = ok(get("/api/me/weather", farmerIn("Smallwadi", "Barshi", "Solapur")));
        assertThat(weather.<String>get("$.place")).isEqualTo("Barshi");
    }

    @Test
    void usesThePlaceOfThePhone() {
        String farmer = farmerIn("Vansagaon", "Niphad", "Nashik"); // Vanasgaon in the list
        // in the next field: the weather of the village
        assertThat(ok(get("/api/me/weather?lat=20.13&lon=74.12", farmer)).<String>get("$.place")).isEqualTo("Vansagaon");
        assertThat(forecasts()).hasSize(1);
        // further away: the weather there, asked with a rounded place, and once for two who are close together
        Response away = ok(get("/api/me/weather?lat=20.21234&lon=73.81234", farmer));
        assertThat(away.<String>get("$.place")).isEqualTo("Dindori");
        assertThat(forecasts().getLast()).contains("q=20.2,73.8&");
        ok(get("/api/me/weather?lat=20.2001&lon=73.8012", farmer));
        assertThat(forecasts()).hasSize(2);
        // not in India, or not a place: the village
        assertThat(ok(get("/api/me/weather?lat=51.5&lon=-0.1", farmer)).<String>get("$.place")).isEqualTo("Vansagaon");
        assertThat(get("/api/me/weather?lat=x&lon=y", farmer).status()).isEqualTo(400);
    }

    @Test
    void thePhoneKnowsBetterThanTheTaluka() {
        String farmer = farmerIn("Newwadi", "Niphad", "Nashik");
        assertThat(ok(get("/api/me/weather", farmer)).<String>get("$.place")).isEqualTo("Niphad");
        ok(get("/api/me/weather?lat=20.13&lon=74.12", farmer));
        assertThat(forecasts().getLast()).contains("q=20.15,74.1&");
    }

    @Test
    void tellsTheConsultantWhichVillagesHaveTheirOwnWeather() {
        farmerIn("Vansagaon", "Niphad", "Nashik");
        farmerIn("Newwadi", "Niphad", "Nashik");
        farmerIn("Nowhere", "", "");
        Response villages = ok(get("/api/villages", consultant));
        assertThat(villages.<List<String>>get("$[*].name")).containsExactly("Newwadi", "Nowhere", "Vansagaon");
        assertThat(villages.<List<Boolean>>get("$[*].weatherVillage")).containsExactly(false, false, true);
        assertThat(villages.<List<String>>get("$[*].weatherPlace")).containsExactly("Niphad", null, "Vansagaon");
        assertThat(ASKED).isEmpty();
        assertThat(ok(get("/api/villages/similar?name=Vanesgon&taluka=Niphad&district=Nashik", consultant))
                .<String>get("$[0]")).isEqualTo("Vanasgaon");
        assertThat(get("/api/villages/similar?name=Vanesgon", farmerIn("Ozar", "Niphad", "Nashik")).status()).isEqualTo(403);
    }

    @Test
    void manyAtOnceAreOneQuestion() throws Exception {
        String farmer = farmerIn("Chandori", "Niphad", "Nashik");
        try (ExecutorService phones = Executors.newFixedThreadPool(30)) {
            List<Callable<Integer>> all = Collections.nCopies(30, () -> get("/api/me/weather", farmer).status());
            for (Future<Integer> answer : phones.invokeAll(all)) {
                assertThat(answer.get()).isEqualTo(200);
            }
        }
        assertThat(forecasts()).hasSize(1);
    }

    @Test
    void saysSoWhenThereIsNoWeather() {
        assertThat(get("/api/me/weather", farmerIn("Nowhere", "", "")).status()).isEqualTo(404);
        String farmer = farmerIn("Elsewhere", "Niphad", "Nashik");
        broken = true;
        assertThat(get("/api/me/weather", farmer).status()).isEqualTo(503);
        // the next one is not sent there again at once
        int before = ASKED.size();
        assertThat(get("/api/me/weather", farmer).status()).isEqualTo(503);
        assertThat(ASKED).hasSize(before);
        assertThat(get("/api/me/weather", consultant).status()).isEqualTo(403);
        assertThat(get("/api/me/weather", null).status()).isEqualTo(401);
    }
}
