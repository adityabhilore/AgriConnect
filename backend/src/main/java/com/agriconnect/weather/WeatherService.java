package com.agriconnect.weather;

import java.net.http.HttpClient;
import java.text.Normalizer;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.agriconnect.common.ApiException;

import lombok.extern.slf4j.Slf4j;

/**
 * The weather at a village, hour by hour, from Open-Meteo. Only the name of the place is sent there, nothing about
 * the farmer. Farmers of one village share an answer, so the service is asked at most four times an hour for each village.
 */
@Service
@Slf4j
public class WeatherService {

    private static final Duration FRESH = Duration.ofMinutes(15); // how often the service measures again
    /** With no connection, an old forecast is better than none, but not for long */
    private static final Duration USABLE = Duration.ofHours(6);
    private static final int DAYS = 3;

    /** @param time in India, like 2026-12-29T06:00 */
    public record Hour(String time, double temperature, double humidity, double wind, double rain, int rainChance,
            int sky) {
    }

    /** @param time in India, when this was measured
     *  @param wind in km/h
     *  @param sky  weather code of the WMO: 0 is clear, 61 is rain */
    public record Now(String time, double temperature, double wind, int sky) {
    }

    /** @param now   empty when the service does not give it
     *  @param place where the forecast is for: the village, or the taluka or district when the village is not known */
    public record Forecast(String place, Instant updatedAt, Now now, List<Hour> hours) {
    }

    record Place(String name, double latitude, double longitude, String admin1, String admin2, String admin3) {
        /** Names come as "Sholāpur District", so accents and the word district do not count. */
        boolean isIn(String area) {
            return !area.isBlank() && Stream.of(admin2, admin3).filter(Objects::nonNull)
                    .anyMatch(part -> plain(part).equals(plain(area)));
        }

        private static String plain(String name) {
            return Normalizer.normalize(name, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT)
                    .replace("district", "").strip();
        }
    }

    record Places(List<Place> results) {
    }

    record Hourly(List<String> time, List<Double> temperature_2m, List<Double> relative_humidity_2m,
            List<Double> wind_speed_10m, List<Double> precipitation, List<Integer> precipitation_probability,
            List<Integer> weather_code) {
    }

    record Current(String time, Double temperature_2m, Double wind_speed_10m, Integer weather_code) {
    }

    record Answer(Current current, Hourly hourly) {
    }

    private final Map<List<String>, Forecast> forecasts = new ConcurrentHashMap<>();
    private final Map<List<String>, Place> places = new ConcurrentHashMap<>();
    private final RestClient client;
    private final Clock clock;
    private final String placesUrl;
    private final String forecastUrl;
    private final String key;

    WeatherService(Clock clock, @Value("${app.weather.places-url}") String placesUrl,
            @Value("${app.weather.forecast-url}") String forecastUrl, @Value("${app.weather.key}") String key) {
        JdkClientHttpRequestFactory requests = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build());
        requests.setReadTimeout(Duration.ofSeconds(6));
        this.client = RestClient.builder().requestFactory(requests).build();
        this.clock = clock;
        this.placesUrl = placesUrl;
        this.forecastUrl = forecastUrl;
        this.key = key;
    }

    public Forecast at(String village, String taluka, String district) {
        List<String> area = List.of(village, taluka, district);
        Forecast known = forecasts.get(area);
        if (known != null && age(known).compareTo(FRESH) < 0) {
            return known;
        }
        try {
            Forecast forecast = ask(area);
            forecasts.put(area, forecast);
            return forecast;
        } catch (RestClientException e) {
            log.warn("No weather: {}", e.getClass().getSimpleName()); // the message can hold the key
            if (known != null && age(known).compareTo(USABLE) < 0) {
                return known;
            }
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "The weather is not available now");
        }
    }

    private Duration age(Forecast forecast) {
        return Duration.between(forecast.updatedAt(), clock.instant());
    }

    private Forecast ask(List<String> area) {
        Place place = places.get(area);
        if (place == null) {
            place = find(area);
            places.put(area, place);
        }
        Answer answer = client.get()
                .uri(forecastUrl + "?latitude={lat}&longitude={lon}&current=temperature_2m,wind_speed_10m,weather_code"
                        + "&hourly=temperature_2m,relative_humidity_2m,"
                        + "wind_speed_10m,precipitation,precipitation_probability,weather_code"
                        + "&timezone=Asia/Kolkata&forecast_days=" + DAYS + withKey(),
                        place.latitude(), place.longitude(), key)
                .retrieve().body(Answer.class);
        Hourly h = answer.hourly();
        List<Hour> hours = IntStream.range(0, h.time().size())
                .filter(i -> h.temperature_2m().get(i) != null && h.relative_humidity_2m().get(i) != null
                        && h.wind_speed_10m().get(i) != null)
                .mapToObj(i -> new Hour(h.time().get(i), h.temperature_2m().get(i), h.relative_humidity_2m().get(i),
                        h.wind_speed_10m().get(i), orZero(h.precipitation().get(i)).doubleValue(),
                        orZero(h.precipitation_probability().get(i)).intValue(),
                        orZero(h.weather_code().get(i)).intValue()))
                .toList();
        return new Forecast(place.name(), clock.instant(), now(answer.current()), hours);
    }

    private static Now now(Current c) {
        if (c == null || c.temperature_2m() == null || c.wind_speed_10m() == null) {
            return null;
        }
        return new Now(c.time(), c.temperature_2m(), c.wind_speed_10m(), orZero(c.weather_code()).intValue());
    }

    private static Number orZero(Number value) {
        return value == null ? 0 : value;
    }

    /**
     * Many villages share a name, so a village only counts when it lies in the right taluka or district.
     * Otherwise the taluka is used, and then the district.
     */
    private Place find(List<String> area) {
        String taluka = area.get(1);
        String district = area.get(2);
        for (String name : area) {
            List<Place> found = name.isBlank() ? List.of() : search(name);
            Optional<Place> place = found.stream().filter(p -> p.isIn(taluka)).findFirst()
                    .or(() -> found.stream().filter(p -> p.isIn(district)).findFirst());
            if (place.isPresent()) {
                return place.get();
            }
        }
        throw ApiException.notFound("Weather for this village");
    }

    private List<Place> search(String name) {
        Places found = client.get()
                .uri(placesUrl + "?name={name}&countryCode=IN&count=30&language=en&format=json" + withKey(), name, key)
                .retrieve().body(Places.class);
        return found == null || found.results() == null ? List.of() : found.results();
    }

    private String withKey() {
        return key.isBlank() ? "" : "&apikey={key}";
    }
}
