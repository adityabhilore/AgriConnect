package com.agriconnect.common;

import java.util.Locale;

public final class Text {

    private Text() {
    }

    /** Trims and collapses spaces; blank becomes null. */
    public static String clean(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.strip().replaceAll("\\s+", " ");
    }

    public static String cleanOrEmpty(String value) {
        String cleaned = clean(value);
        return cleaned == null ? "" : cleaned;
    }

    /** Keeps line breaks, for longer notes; blank becomes null. */
    public static String cleanNote(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }

    /** A lower-case "contains" pattern for LIKE ... ESCAPE '!'. Matches everything when blank. */
    public static String likePattern(String search) {
        String escaped = cleanOrEmpty(search).toLowerCase(Locale.ROOT)
                .replace("!", "!!").replace("%", "!%").replace("_", "!_");
        return "%" + escaped + "%";
    }
}
