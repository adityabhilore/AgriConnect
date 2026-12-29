package com.agriconnect;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.sun.net.httpserver.HttpServer;

/** The weather for the farmer's village. A small server on this computer stands in for the weather service. */
class WeatherTest extends ApiTestBase {

    static final List<String> ASKED = new CopyOnWriteArrayList<>();
    static volatile boolean broken;
    static final String STUB = startStub();

    String consultant;
    long grapes;

    private static String place(String name, String district, String taluka, double latitude) {
        return """
                {"name":"%s","latitude":%s,"longitude":74.1,"admin1":"Maharashtra","admin2":"%s","admin3":"%s"}"""
                .formatted(name, latitude, district, taluka);
    }

    private static String answer(String query) {
        if (query.contains("latitude=")) {
            return """
                    {"current":{"time":"2026-12-29T06:15","temperature_2m":18.4,"wind_speed_10m":3.2,"weather_code":2},
                    "hourly":{"time":["2026-12-29T06:00","2026-12-29T07:00"],"temperature_2m":[18.1,null],
                    "relative_humidity_2m":[78,80],"wind_speed_10m":[0.7,1.6],"precipitation":[0.2,0],
                    "precipitation_probability":[null,10],"weather_code":[1,1]}}""";
        }
        if (query.contains("name=Pimpalgaon&")) {
            return "{\"results\":[" + place("Pimpalgaon", "Yavatmal District", "Kalamb", 1) + ","
                    + place("Pimpalgaon", "Nashik", "Malegaon", 2) + "," + place("Pimpalgaon", "Nashik", "Niphad", 3) + "]}";
        }
        if (query.contains("name=Barshi&")) {
            return "{\"results\":[" + place("Barshi", "Shol\\u0101pur District", "B\\u0101rshi", 4) + "]}";
        }
        return "{}";
    }

    private static String startStub() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/", exchange -> {
                String query = URLDecoder.decode(exchange.getRequestURI().getRawQuery(), StandardCharsets.UTF_8);
                ASKED.add(query);
                byte[] body = answer(query).getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(broken ? 500 : 200, body.length);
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

    @Test
    void usesTheVillageInTheRightTalukaAndAsksOnce() {
        String farmer = farmerIn("Pimpalgaon", "Niphad", "Nashik");
        Response weather = ok(get("/api/me/weather", farmer));
        assertThat(weather.<String>get("$.place")).isEqualTo("Pimpalgaon");
        assertThat(ASKED).hasSize(2);
        assertThat(ASKED.get(1)).contains("latitude=3.0").doesNotContain("Ramesh");
        // an hour without a temperature is left out, a missing chance of rain counts as none
        assertThat(weather.<List<Object>>get("$.hours")).hasSize(1);
        assertThat(weather.number("$.hours[0].temperature")).isEqualTo(18.1);
        assertThat(weather.<String>get("$.now.time")).isEqualTo("2026-12-29T06:15");
        assertThat(weather.number("$.now.temperature")).isEqualTo(18.4);
        assertThat(weather.number("$.now.wind")).isEqualTo(3.2);
        assertThat(weather.number("$.hours[0].rainChance")).isZero();

        broken = true;
        assertThat(get("/api/me/weather", farmer).status()).isEqualTo(200);
        assertThat(ASKED).hasSize(2);
    }

    @Test
    void usesTheTalukaWhenTheVillageIsNotKnown() {
        Response weather = ok(get("/api/me/weather", farmerIn("Smallwadi", "Barshi", "Solapur")));
        assertThat(weather.<String>get("$.place")).isEqualTo("Barshi");
    }

    @Test
    void saysSoWhenThereIsNoWeather() {
        assertThat(get("/api/me/weather", farmerIn("Nowhere", "", "")).status()).isEqualTo(404);
        String farmer = farmerIn("Elsewhere", "Niphad", "Nashik");
        broken = true;
        assertThat(get("/api/me/weather", farmer).status()).isEqualTo(503);
        assertThat(get("/api/me/weather", consultant).status()).isEqualTo(403);
        assertThat(get("/api/me/weather", null).status()).isEqualTo(401);
    }
}
