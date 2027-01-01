package com.agriconnect.farmer;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.agriconnect.crop.Crop;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One crop on one piece of a farmer's land. */
@Entity
@Table(name = "plots")
@Getter
@Setter
@NoArgsConstructor
public class Plot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id")
    private Farmer farmer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "crop_id")
    private Crop crop;

    private String name;
    private String variety;
    /** Tells plots of the same crop apart: Grapes 1, Grapes 2. */
    private int plotNumber = 1;
    /** Day 1 of this season: the pruning or planting date. Empty when days are not counted. */
    private LocalDate cycleStart;
    private BigDecimal areaAcres;
    private boolean active = true;
}
