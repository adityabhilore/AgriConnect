package com.agriconnect.farmer;

import java.math.BigDecimal;

/** A negative outstanding amount means the farmer has paid in advance. */
public record Balance(BigDecimal totalFee, BigDecimal paid, BigDecimal outstanding, Status status) {

    public enum Status {
        NO_FEE, PENDING, PARTIAL, PAID
    }
}
