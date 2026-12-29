package com.agriconnect.payment;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import com.agriconnect.farmer.Farmer;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "payments")
@Getter
@Setter
@NoArgsConstructor
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "farmer_id")
    private Farmer farmer;

    private BigDecimal amount;
    private LocalDate paidOn;

    @Enumerated(EnumType.STRING)
    private PaymentMethod method;

    private String reference;
    private String note;
    /** The kind of picture in payment_photos, e.g. image/jpeg. Empty when there is none. */
    private String photoType;

    /** Set when the entry was a mistake; it then no longer counts. */
    private Instant voidedAt;
    private String voidReason;
}
