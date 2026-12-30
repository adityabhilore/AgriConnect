package com.agriconnect.weather;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import com.agriconnect.weather.PlaceFinder.Place;

class PlaceFinderTest {

    private final PlaceFinder finder = new PlaceFinder();

    @ParameterizedTest
    @CsvSource({
            "Ozar, Niphad, Nashik, Ozar, 20.09, 73.93",
            "Chandori, Niphad, Nashik, Chandori, 20.02, 74.00", // six villages have this name
            "Dindori, Dindori, Nashik, Dindori, 20.20, 73.83", // a district of Madhya Pradesh too
            "Dindori, Niphad, Nashik, Dindori, 20.03, 74.15", // and a second one in the next taluka
            "Kasbe Sukene, Niphad, Nashik, Kasbe Sukene, 20.07, 74.01",
            "Pimpalgaon, Niphad, Nashik, Pimpalgaon, 20.17, 73.99", // the town, not the village near Lasalgaon
            "Pimpalgaon Najik, Niphad, Nashik, Pimpalgaon Najik, 20.15, 74.20",
            "Vanasgaon, Niphad, Nashik, Vanasgaon, 20.15, 74.15",
            "Vansagaon, Niphad, Nashik, Vansagaon, 20.15, 74.15", // other ways to write it
            "Wansgaon, Niphad, Nashik, Wansgaon, 20.15, 74.15",
            "Vanasgav, Niphad, Nashik, Vanasgav, 20.15, 74.15",
            "Newwadi, Yeola, Nashik, Yeola, 20.04, 74.48",
            "Newwadi, Deola, Nashik, Deola, 20.46, 74.18", // one letter from Yeola
            "Newwadi, Chandwad, Nasik, Chandwad, 20.33, 74.24",
            "Newwadi, Satana, Nashik, Satana, 20.59, 74.20", // its taluka is called Baglan
            "Newwadi, , Nashik, Nashik, 20.00, 73.79",
            "Newwadi, Nowhere, Beed, Beed, 18.99, 75.76",
            "Tasgaon, Tasgaon, Sangli, Tasgaon, 17.04, 74.60",
            "ओझर, निफाड, नाशिक, ओझर, 20.09, 73.93",
            "Newwadi, Barshi, '', Barshi, 18.23, 75.69"
    })
    void findsThePlace(String village, String taluka, String district, String name, double lat, double lon) {
        Place place = finder.find(village, taluka == null ? "" : taluka, district).orElseThrow();
        assertThat(place.name()).isEqualTo(name);
        assertThat(place.kmTo(lat, lon)).as(place.toString()).isLessThan(6);
    }

    @Test
    void tellsAVillageFromItsTaluka() {
        assertThat(finder.find("Vansagaon", "Niphad", "Nashik").orElseThrow().village()).isTrue();
        assertThat(finder.find("Newwadi", "Niphad", "Nashik").orElseThrow().village()).isFalse();
    }

    @Test
    void offersNamesThatAreAlmostTheSame() {
        assertThat(finder.similar("Vanesgon", "Niphad", "Nashik")).first().isEqualTo("Vanasgaon");
        assertThat(finder.similar("Vanasgaon", "Niphad", "")).first().isEqualTo("Vanasgaon");
        assertThat(finder.similar("Vanasgaon", "", "")).isEmpty();
        assertThat(finder.similar("Vanasgaon", "Nowhere", "")).isEmpty();
        assertThat(finder.similar("", "Niphad", "Nashik")).isEmpty();
    }

    @ParameterizedTest
    @CsvSource({ "Ozar, '', ''", "Ozar, Niphad, Atlantis", "Ozar, Nowhere, ''" })
    void ratherNoneThanAnotherPlace(String village, String taluka, String district) {
        assertThat(finder.find(village, taluka, district)).isEmpty();
    }
}
