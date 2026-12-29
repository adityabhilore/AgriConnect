package com.agriconnect.visit;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** What to give on one day. Doses are for `doseLitres` of water; the plot gets `waterLitres` in all. */
@Entity
@Table(name = "sprays")
@Getter
@Setter
@NoArgsConstructor
public class Spray {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "visit_id")
    private Visit visit;

    private int position;
    private LocalDate sprayDate;
    /** Empty when no water is used; each dose is then the whole amount. */
    private BigDecimal waterLitres;
    private BigDecimal doseLitres;
    @Enumerated(EnumType.STRING)
    private ApplicationMethod applicationMethod;
    private String instructions;
    /** The day the farmer marked it as given. */
    private LocalDate doneOn;
    /** A later visit that called this spray off. The farmer no longer sees it. */
    private Long stoppedByVisitId;

    @OneToMany(mappedBy = "spray", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    private List<SprayProduct> products = new ArrayList<>();
}
