package com.agriconnect.weather;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.function.Predicate;
import java.util.stream.Stream;

import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * Finds where a village is, in a list of GeoNames inside the program. Many villages share a name, so a village only
 * counts inside its own taluka or district; otherwise the taluka is used, and then the district. The list has the
 * villages of Maharashtra, and the talukas and districts of all India. It is read only for a village that is new.
 */
@Component
class PlaceFinder {

    private static final String LIST = "places/india.tsv";

    /** @param name as the consultant wrote it */
    record Place(String name, double lat, double lon) {
        double kmTo(double latitude, double longitude) {
            double north = (latitude - lat) * 111.2;
            double east = (longitude - lon) * 111.2 * Math.cos(Math.toRadians((latitude + lat) / 2));
            return Math.hypot(north, east);
        }
    }

    private record Entry(char level, String district, String taluka, double lat, double lon, List<String> names) {
        Place as(String name) {
            return new Place(name, lat, lon);
        }
    }

    Optional<Place> find(String village, String taluka, String district) {
        List<Entry> all = read();
        Optional<Entry> d = exact(all, 'D', district, e -> true).or(() -> close(all, 'D', district, e -> true));
        if (!district.isBlank() && d.isEmpty()) {
            return Optional.empty(); // rather none than the weather of another part of India
        }
        Predicate<Entry> inDistrict = e -> d.isEmpty() || e.district().equals(d.get().district());
        // The town of a taluka can have another name than the taluka, like Satana in Baglan
        Optional<Entry> t = exact(all, 'T', taluka, inDistrict)
                .or(() -> d.flatMap(known -> only(all, 'V', taluka, inDistrict)))
                .or(() -> close(all, 'T', taluka, inDistrict));
        if (t.isPresent()) {
            Entry town = t.get();
            Predicate<Entry> inTaluka = e -> e.district().equals(town.district()) && e.taluka().equals(town.taluka());
            return exact(all, 'V', village, inTaluka).or(() -> close(all, 'V', village, inTaluka)).map(v -> v.as(village))
                    // the middle of the taluka can be far from its town
                    .or(() -> exact(all, 'V', taluka, inTaluka).or(() -> Optional.of(town)).map(v -> v.as(taluka)));
        }
        if (d.isEmpty()) {
            return Optional.empty();
        }
        return only(all, 'V', village, inDistrict).map(v -> v.as(village))
                .or(() -> exact(all, 'V', district, inDistrict).or(() -> d).map(v -> v.as(district)));
    }

    private static Optional<Entry> exact(List<Entry> all, char level, String name, Predicate<Entry> where) {
        String wanted = plain(name);
        return wanted.isEmpty() ? Optional.empty() : in(all, level, where, wanted::equals).findFirst();
    }

    /**
     * A name that starts the same and differs in one letter, like Yevla and Yeola, or for a village the longest word of
     * its name, like Sukene in Kasbe Sukene. Only when there is just one such place.
     */
    private static Optional<Entry> close(List<Entry> all, char level, String name, Predicate<Entry> where) {
        String wanted = plain(name);
        if (wanted.length() > 4) {
            List<Entry> found = in(all, level, where, other -> other.charAt(0) == wanted.charAt(0) && oneLetter(wanted, other)).toList();
            if (found.size() == 1) {
                return Optional.of(found.getFirst());
            }
        }
        String word = Stream.of(name.split("[^\\p{L}\\p{M}]+")).map(PlaceFinder::plain)
                .reduce("", (a, b) -> b.length() > a.length() ? b : a);
        return level == 'V' && word.length() > 4 ? exact(all, level, word, where) : Optional.empty();
    }

    /** Only when there is one with this name */
    private static Optional<Entry> only(List<Entry> all, char level, String name, Predicate<Entry> where) {
        String wanted = plain(name);
        List<Entry> found = wanted.isEmpty() ? List.of() : in(all, level, where, wanted::equals).toList();
        return found.size() == 1 ? Optional.of(found.getFirst()) : Optional.empty();
    }

    private static Stream<Entry> in(List<Entry> all, char level, Predicate<Entry> where, Predicate<String> fits) {
        return all.stream().filter(e -> e.level() == level && where.test(e))
                .filter(e -> e.names().stream().map(PlaceFinder::plain).anyMatch(n -> !n.isEmpty() && fits.test(n)));
    }

    /** The same for the usual ways to write a name: Chandwad and Chandvad, Bid and Beed, with or without accents */
    static String plain(String name) {
        String letters = Normalizer.normalize(name, Normalizer.Form.NFD).toLowerCase(Locale.ROOT)
                .replaceAll("[\\u0300-\\u036f]", "").replaceAll("\\b(district|taluka|tehsil|division)\\b", "")
                .replaceAll("[^\\p{L}\\p{M}]", "");
        return letters.replace('w', 'v').replace("ee", "i").replace("oo", "u").replaceAll("([a-z])\\1", "$1");
    }

    private static boolean oneLetter(String a, String b) {
        if (Math.abs(a.length() - b.length()) > 1) {
            return false;
        }
        int start = 0;
        while (start < Math.min(a.length(), b.length()) && a.charAt(start) == b.charAt(start)) {
            start++;
        }
        int end = 0;
        while (end < Math.min(a.length(), b.length()) - start
                && a.charAt(a.length() - 1 - end) == b.charAt(b.length() - 1 - end)) {
            end++;
        }
        return Math.max(a.length(), b.length()) - start - end <= 1;
    }

    private static List<Entry> read() {
        List<Entry> entries = new ArrayList<>(33_000);
        try (BufferedReader lines = new BufferedReader(
                new InputStreamReader(new ClassPathResource(LIST).getInputStream(), StandardCharsets.UTF_8))) {
            for (String line = lines.readLine(); line != null; line = lines.readLine()) {
                if (!line.startsWith("#")) {
                    String[] part = line.split("\t");
                    // the number of a district is only unique in its state
                    entries.add(new Entry(part[0].charAt(0), part[1] + "." + part[2], part[3], Double.parseDouble(part[4]),
                            Double.parseDouble(part[5]), List.of(part[6].split("\\|"))));
                }
            }
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return entries;
    }
}
