package com.agriconnect.farmer;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** The fee agreed for one plot for one year. Later changes to the crop's fee do not affect it. */
@Entity
@Table(name = "fee_agreements")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FeeAgreement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id")
    private Farmer farmer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "plot_id")
    private Plot plot;

    private String cropName;
    private BigDecimal areaAcres;
    private BigDecimal feePerAcre;
    private BigDecimal totalFee;
    private LocalDate startDate;
    private LocalDate endDate;
    private boolean cancelled;

    FeeAgreement(Plot plot, BigDecimal feePerAcre, LocalDate startDate) {
        this.farmer = plot.getFarmer();
        this.plot = plot;
        this.cropName = plot.getCrop().getName();
        this.startDate = startDate;
        this.endDate = startDate.plusYears(1).minusDays(1);
        setTerms(plot.getAreaAcres(), feePerAcre);
    }

    final void setTerms(BigDecimal areaAcres, BigDecimal feePerAcre) {
        this.areaAcres = areaAcres;
        this.feePerAcre = feePerAcre;
        this.totalFee = areaAcres.multiply(feePerAcre).setScale(2, RoundingMode.HALF_UP);
    }

    void cancel() {
        cancelled = true;
    }
}
