package com.agriconnect.crop;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Stream;

import com.agriconnect.common.Text;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** An agricultural product a farmer grows, with the consultant's current yearly fee per acre. */
@Entity
@Table(name = "crops")
@Getter
@Setter
@NoArgsConstructor
public class Crop {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long consultantId;
    private String name;
    private BigDecimal feePerAcre;
    private boolean active = true;
    /** Names to choose from for a plot, e.g. Sonaka or Thompson. Empty for crops without varieties. */
    private List<String> varieties = List.of();

    /** The variety as it is spelled in the list. A new one is added, so it can be chosen next time. */
    public String variety(String typed) {
        String name = Text.clean(typed);
        if (name == null) {
            return null;
        }
        return varieties.stream().filter(name::equalsIgnoreCase).findFirst().orElseGet(() -> {
            varieties = Stream.concat(varieties.stream(), Stream.of(name)).toList();
            return name;
        });
    }
}
