package com.agriconnect.visit;

import java.math.BigDecimal;

import com.agriconnect.product.Product;
import com.agriconnect.product.Unit;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "spray_products")
@Getter
@Setter
@NoArgsConstructor
public class SprayProduct {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "spray_id")
    private Spray spray;

    private int position;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id")
    private Product product;

    /** Name and type as they were on the day, even if the product is renamed later. */
    private String productName;
    private String productType;
    private BigDecimal dose;
    @Enumerated(EnumType.STRING)
    private Unit unit;
}
