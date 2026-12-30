package com.agriconnect.weather;

import java.net.http.HttpClient;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import com.agriconnect.common.ApiException;
import com.agriconnect.weather.PlaceFinder.Place;

import lombok.extern.slf4j.Slf4j;

/**
 * The weather at a village or where the phone is, hour by hour, from WeatherAPI.com. Only a place is sent there, nothing
 * about the farmer. The free plan has 100,000 questions a month, so everybody near one place shares an answer.
 */
@Service
@Slf4j
public class WeatherService {

    private static final Duration FRESH = Duration.ofMinutes(50);
    /** Their terms: what was measured may be kept for one hour */
    private static final Duration MEASURED = Duration.ofMinutes(60);
    /** With no connection, an old forecast is better than none, but not for long */
    private static final Duration USABLE = Duration.ofHours(6);
    /** After a failure, everybody else asking for this place is not sent there again at once */
    private static final Duration PAUSE = Duration.ofMinutes(1);
    private static final int DAYS = 3; // as many as the free plan gives

    private static final double SAME_PLACE = 15; // km: a phone this close to the village gets the weather of the village

    /** @param time      in India, like 2026-12-29T06:00
     *  @param wind      in km/h, like gust
     *  @param direction where the wind comes from, in degrees: 0 is north, 90 is east
     *  @param sky       weather code of the WMO: 0 is clear, 61 is rain */
    public record Hour(String time, double temperature, double humidity, double wind, Double gust, Integer direction,
            double rain, int rainChance, int sky) {
    }

    public record Day(String date, double low, double high, double wind, double rain, int rainChance, int sky) {
    }

    /** @param time in India, when this was measured
     *  @param rain in mm, in the last hour */
    public record Now(String time, double temperature, Double humidity, double wind, Double gust, Integer direction,
            double rain, int sky) {
    }

    /** @param now   empty when the service does not give it
     *  @param place where the forecast is for: the village, or the taluka or district when the village is not known */
    public record Forecast(String place, Instant updatedAt, Now now, List<Hour> hours, List<Day> days) {
        Forecast withoutNow() {
            return new Forecast(place, updatedAt, null, hours, days);
        }
    }

    record Location(String name) {
    }

    record Condition(Integer code) {
    }

    record Current(String last_updated, Double temp_c, Double humidity, Double wind_kph, Double gust_kph,
            Double wind_degree, Double precip_mm, Condition condition) {
    }

    record HourAnswer(String time, Double temp_c, Double humidity, Double wind_kph, Double gust_kph,
            Double wind_degree, Double precip_mm, Double chance_of_rain, Condition condition) {
    }

    record DayAnswer(Double mintemp_c, Double maxtemp_c, Double maxwind_kph, Double totalprecip_mm,
            Double daily_chance_of_rain, Condition condition) {
    }

    record ForecastDay(String date, DayAnswer day, List<HourAnswer> hour) {
    }

    record Days(List<ForecastDay> forecastday) {
    }

    record Answer(Location location, Current current, Days forecast) {
    }

    private final Map<Object, Forecast> forecasts = new ConcurrentHashMap<>();
    private final Map<Object, Instant> failures = new ConcurrentHashMap<>();
    private final Map<Object, Object> locks = new ConcurrentHashMap<>();
    /** Empty for a village that is not in the list */
    private final Map<List<String>, Optional<Place>> places = new ConcurrentHashMap<>();
    private final PlaceFinder finder;
    private final RestClient client;
    private final Clock clock;
    private final String url;
    private final String key;

    WeatherService(Clock clock, PlaceFinder finder, @Value("${app.weather.url}") String url,
            @Value("${app.weather.key}") String key) {
        JdkClientHttpRequestFactory requests = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(4)).build());
        requests.setReadTimeout(Duration.ofSeconds(6));
        this.client = RestClient.builder().requestFactory(requests).build();
        this.clock = clock;
        this.finder = finder;
        this.url = url;
        this.key = key.strip();
        if (this.key.isEmpty()) {
            log.warn("The farmer app shows no weather: WEATHER_KEY is empty. A free key: https://www.weatherapi.com/signup");
        }
    }

    /** The weather at the village */
    public Forecast at(String village, String taluka, String district) {
        List<String> area = List.of(village, taluka, district);
        return shared(area, () -> ask(placeOf(area).orElseThrow(() -> ApiException.notFound("Weather for this village"))));
    }

    /** Where the weather for a village is from
     *  @param place   the village, or its taluka or district; null when there is no weather for it
     *  @param village whether it is the village itself */
    public record Source(String place, boolean village) {
    }

    public Source sourceFor(String village, String taluka, String district) {
        return placeOf(List.of(village, taluka, district)).map(p -> new Source(p.name(), p.village()))
                .orElse(new Source(null, false));
    }

    /** Names of villages that may be meant */
    public List<String> similar(String village, String taluka, String district) {
        return finder.similar(village, taluka, district);
    }

    /** The weather where the phone is. Close to the village it is the weather of the village. */
    public Forecast near(double latitude, double longitude, String village, String taluka, String district) {
        List<String> area = List.of(village, taluka, district);
        // Rounded to about 5 km: good enough for a forecast, shared by neighbours, and nobody learns where exactly the farmer is
        double lat = Math.round(latitude * 20) / 20.0;
        double lon = Math.round(longitude * 20) / 20.0;
        Place phone = new Place("", lat, lon, false);
        // The middle of the taluka is no reason to leave out where the phone is
        return placeOf(area).filter(place -> place.village() && place.kmTo(latitude, longitude) <= SAME_PLACE).isPresent()
                ? at(village, taluka, district)
                : shared(phone, () -> ask(phone));
    }

    private interface Question {
        Forecast ask();
    }

    /** Asks once for everybody who wants to know the same */
    private Forecast shared(Object about, Question question) {
        Forecast known = forecasts.get(about);
        if (isYounger(known, FRESH)) {
            return known;
        }
        synchronized (locks.computeIfAbsent(about, a -> new Object())) {
            known = forecasts.get(about);
            if (isYounger(known, FRESH)) {
                return known;
            }
            Instant failed = failures.get(about);
            if (key.isEmpty() || (failed != null && failed.plus(PAUSE).isAfter(clock.instant()))) {
                return orOld(known);
            }
            try {
                Forecast forecast = question.ask();
                forecasts.values().removeIf(old -> !isYounger(old, USABLE));
                forecasts.put(about, forecast);
                failures.remove(about);
                return forecast;
            } catch (RestClientException e) {
                failures.put(about, clock.instant());
                log.warn("No weather: {}", reason(e));
                return orOld(known);
            }
        }
    }

    private Forecast orOld(Forecast known) {
        if (isYounger(known, USABLE)) {
            return isYounger(known, MEASURED) ? known : known.withoutNow();
        }
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "The weather is not available now");
    }

    private boolean isYounger(Forecast forecast, Duration age) {
        return forecast != null && forecast.updatedAt().plus(age).isAfter(clock.instant());
    }

    /** Without the text of the error, because it can hold the key */
    private static String reason(RestClientException e) {
        if (e instanceof RestClientResponseException answer) {
            return switch (answer.getStatusCode().value()) {
                case 401 -> "WeatherAPI.com does not accept the key, check WEATHER_KEY";
                case 403 -> "the key is blocked, or the questions of this month are used up";
                default -> "WeatherAPI.com answered " + answer.getStatusCode().value();
            };
        }
        return e.getClass().getSimpleName();
    }

    private Forecast ask(Place place) {
        Answer answer = client.get()
                .uri(url + "/forecast.json?key={key}&q={lat},{lon}&days=" + DAYS + "&aqi=no&alerts=no", key, place.lat(),
                        place.lon())
                .retrieve().body(Answer.class);
        if (answer == null || answer.forecast() == null || answer.forecast().forecastday() == null) {
            throw new RestClientException("No forecast in the answer");
        }
        List<ForecastDay> days = answer.forecast().forecastday().stream().limit(DAYS).toList();
        String name = !place.name().isEmpty() || answer.location() == null ? place.name() : answer.location().name();
        return new Forecast(name, clock.instant(), now(answer.current()),
                days.stream().filter(d -> d.hour() != null).flatMap(d -> d.hour().stream()).map(WeatherService::hour)
                        .filter(Objects::nonNull).toList(),
                days.stream().map(WeatherService::day).filter(Objects::nonNull).toList());
    }

    private static Now now(Current c) {
        if (c == null || c.last_updated() == null || c.temp_c() == null || c.wind_kph() == null) {
            return null;
        }
        return new Now(time(c.last_updated()), c.temp_c(), c.humidity(), c.wind_kph(), c.gust_kph(),
                degrees(c.wind_degree()), orZero(c.precip_mm()), sky(c.condition()));
    }

    /** An hour that misses something the advice for spraying needs is left out */
    private static Hour hour(HourAnswer h) {
        if (h.time() == null || h.temp_c() == null || h.humidity() == null || h.wind_kph() == null) {
            return null;
        }
        return new Hour(time(h.time()), h.temp_c(), h.humidity(), h.wind_kph(), h.gust_kph(), degrees(h.wind_degree()),
                orZero(h.precip_mm()), (int) orZero(h.chance_of_rain()), sky(h.condition()));
    }

    private static Day day(ForecastDay d) {
        DayAnswer day = d.day();
        if (d.date() == null || day == null || day.mintemp_c() == null || day.maxtemp_c() == null) {
            return null;
        }
        return new Day(d.date(), day.mintemp_c(), day.maxtemp_c(), orZero(day.maxwind_kph()),
                orZero(day.totalprecip_mm()), (int) orZero(day.daily_chance_of_rain()), sky(day.condition()));
    }

    /** They write "2026-12-29 06:00" */
    private static String time(String theirs) {
        return theirs.replace(' ', 'T');
    }

    private static double orZero(Double value) {
        return value == null ? 0 : value;
    }

    private static Integer degrees(Double value) {
        return value == null ? null : (int) Math.round(value) % 360;
    }

    /** Their code as one of the WMO, see https://www.weatherapi.com/docs/weather_conditions.json */
    private static int sky(Condition condition) {
        int code = condition == null || condition.code() == null ? 1000 : condition.code();
        return switch (code) {
            case 1000 -> 0;
            case 1003 -> 2;
            case 1006, 1009 -> 3;
            case 1087, 1273, 1276, 1279, 1282 -> 95;
            default -> code < 1063 || code == 1135 || code == 1147 ? 45 : 61; // haze, dust and fog, or else rain
        };
    }

    private Optional<Place> placeOf(List<String> area) {
        return places.computeIfAbsent(area, a -> finder.find(a.get(0), a.get(1), a.get(2)));
    }
}
