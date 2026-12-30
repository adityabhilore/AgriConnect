package com.agriconnect;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.agriconnect.user.AppUser;
import com.agriconnect.user.PasswordService;
import com.agriconnect.user.Role;
import com.agriconnect.user.UserRepository;
import com.jayway.jsonpath.JsonPath;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;

/** Runs the whole API against a real, temporary PostgreSQL. Each test makes its own consultant. */
@SpringBootTest
@AutoConfigureMockMvc
abstract class ApiTestBase {

    static final LocalDate TODAY = LocalDate.now(ZoneId.of("Asia/Kolkata"));
    static final String PASSWORD = "secret123";

    static final EmbeddedPostgres POSTGRES = startPostgres();
    private static final AtomicLong NEXT_MOBILE = new AtomicLong(9000000000L);

    @Autowired
    private MockMvc mvc;
    @Autowired
    private UserRepository users;
    @Autowired
    private PasswordService passwords;

    private static EmbeddedPostgres startPostgres() {
        try {
            return EmbeddedPostgres.start(); // stops itself when the JVM exits
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    /** Overrides every value a developer's own .env could supply. */
    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> POSTGRES.getJdbcUrl("postgres", "postgres"));
        registry.add("spring.datasource.username", () -> "postgres");
        registry.add("spring.datasource.password", () -> "postgres");
        registry.add("app.jwt.secret", () -> "test-secret-test-secret-test-secret-1234");
        registry.add("app.jwt.ttl", () -> "7d");
        registry.add("app.jwt.farmer-ttl", () -> "90d");
        registry.add("app.weather.places-url", () -> WeatherTest.STUB + "/places");
        registry.add("app.weather.forecast-url", () -> WeatherTest.STUB + "/forecast");
        registry.add("app.weather.key", () -> "");
        registry.add("app.consultant.name", () -> "");
        registry.add("app.consultant.mobile", () -> "");
        registry.add("app.consultant.password", () -> "");
    }

    record Response(int status, String body) {
        <T> T get(String path) {
            return JsonPath.read(body, path);
        }

        long id() {
            return ((Number) get("$.id")).longValue();
        }

        double number(String path) {
            return ((Number) get(path)).doubleValue();
        }
    }

    Response call(HttpMethod method, String url, String token, String json) {
        MockHttpServletRequestBuilder builder = request(method, url);
        if (token != null) {
            builder.header("Authorization", "Bearer " + token);
        }
        if (json != null) {
            builder.contentType(MediaType.APPLICATION_JSON).content(json);
        }
        try {
            MockHttpServletResponse response = mvc.perform(builder).andReturn().getResponse();
            return new Response(response.getStatus(), response.getContentAsString(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new AssertionError(method + " " + url + " failed", e);
        }
    }

    Response get(String url, String token) {
        return call(HttpMethod.GET, url, token, null);
    }

    Response post(String url, String token, String json) {
        return call(HttpMethod.POST, url, token, json);
    }

    Response put(String url, String token, String json) {
        return call(HttpMethod.PUT, url, token, json);
    }

    Response delete(String url, String token) {
        return call(HttpMethod.DELETE, url, token, null);
    }

    /** For setup steps: fails the test at once if the call did not succeed. */
    Response ok(Response response) {
        if (response.status() >= 300) {
            throw new AssertionError("Expected success but got " + response);
        }
        return response;
    }

    static String newMobile() {
        return Long.toString(NEXT_MOBILE.incrementAndGet());
    }

    Response login(String mobile, String password) {
        return post("/api/auth/login", null, """
                {"mobile":"%s","password":"%s"}""".formatted(mobile, password));
    }

    String loginToken(String mobile, String password) {
        return ok(login(mobile, password)).get("$.token");
    }

    String newConsultant() {
        AppUser consultant = new AppUser(Role.CONSULTANT, "Test Consultant", newMobile());
        passwords.set(consultant, PASSWORD, false);
        users.save(consultant);
        return loginToken(consultant.getMobile(), PASSWORD);
    }

    long newVillage(String token, String name) {
        return ok(post("/api/villages", token, """
                {"name":"%s","taluka":"Niphad","district":"Nashik"}""".formatted(name))).id();
    }

    long newCrop(String token, String name, int fee) {
        return ok(post("/api/crops", token, """
                {"name":"%s","feePerAcre":%d}""".formatted(name, fee))).id();
    }

    long newProduct(String token, String name, String type) {
        return ok(post("/api/products", token, """
                {"name":"%s","type":"%s"}""".formatted(name, type))).id();
    }

    static String plot(long cropId, double acres) {
        return """
                {"cropId":%d,"areaAcres":%s}""".formatted(cropId, acres);
    }

    static String farmerJson(String name, String mobile, long villageId, String... plots) {
        return """
                {"fullName":"%s","mobile":"%s","password":"%s","villageId":%d,"visitIntervalDays":10,"plots":[%s]}"""
                .formatted(name, mobile, PASSWORD, villageId, String.join(",", plots));
    }

    static String visitJson(long farmerId, LocalDate date, String sprays) {
        return """
                {"farmerId":%d,"visitDate":"%s","cropStage":"Flowering","farmCondition":"GOOD",
                 "observations":"Healthy growth","sprays":[%s]}"""
                .formatted(farmerId, date, sprays);
    }

    static String sprayJson(LocalDate date, String more, String... products) {
        return """
                {"date":"%s",%s"products":[%s]}""".formatted(date, more, String.join(",", products));
    }

    static String dose(long productId, double amount, String unit) {
        return """
                {"productId":%d,"dose":%s,"unit":"%s"}""".formatted(productId, amount, unit);
    }

    static String paymentJson(int amount) {
        return """
                {"amount":%d,"paidOn":"%s","method":"UPI"}""".formatted(amount, TODAY);
    }
}
