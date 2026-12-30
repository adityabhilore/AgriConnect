package com.agriconnect.village;

/** @param weatherPlace   where the weather for its farmers is from: the village, or its taluka or district; null for none
 *  @param weatherVillage whether that is the village itself */
public record VillageDto(Long id, String name, String taluka, String district, long farmerCount, String weatherPlace,
        boolean weatherVillage) {

    /** For the query, which knows nothing about the weather */
    public VillageDto(Long id, String name, String taluka, String district, long farmerCount) {
        this(id, name, taluka, district, farmerCount, null, false);
    }

    VillageDto withWeather(String place, boolean village) {
        return new VillageDto(id, name, taluka, district, farmerCount, place, village);
    }
}
