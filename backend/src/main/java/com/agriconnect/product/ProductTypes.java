package com.agriconnect.product;

import java.util.Collection;
import java.util.List;
import java.util.Locale;

import com.agriconnect.common.Text;

/** Product categories. The known ones are translated in the apps; any other is shown as it was typed. */
final class ProductTypes {

    static final List<String> KNOWN = List.of("FERTILIZER", "PESTICIDE", "FUNGICIDE", "HERBICIDE",
            "GROWTH_REGULATOR", "MICRONUTRIENT", "BIO_PRODUCT", "OTHER");

    private ProductTypes() {
    }

    /** Typing "growth regulator" or repeating an own category in other letters does not make a new one. */
    static String clean(String typed, Collection<String> inUse) {
        String type = Text.clean(typed);
        String key = type.toUpperCase(Locale.ROOT).replace(' ', '_');
        if (KNOWN.contains(key)) {
            return key;
        }
        return inUse.stream().filter(type::equalsIgnoreCase).findFirst().orElse(type);
    }
}
