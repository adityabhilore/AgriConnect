package com.agriconnect.product;

public enum Unit {
    KG, GRAM, LITRE, ML, PACKET, BOTTLE, BAG, PIECE,
    /** Milligrams in each litre. */
    PPM;

    /** A strength stays the same for any amount of water. All other units are amounts. */
    public boolean isStrength() {
        return this == PPM;
    }
}
