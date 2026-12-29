package com.agriconnect.product;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A fertilizer, pesticide etc. that the consultant can recommend. */
@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long consultantId;
    private String name;

    /** One of ProductTypes.KNOWN, or a category the consultant typed. */
    private String type;

    @Enumerated(EnumType.STRING)
    private Unit defaultUnit;

    private boolean active = true;
}
