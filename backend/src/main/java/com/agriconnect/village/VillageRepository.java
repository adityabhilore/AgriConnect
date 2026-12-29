package com.agriconnect.village;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface VillageRepository extends JpaRepository<Village, Long> {

    Optional<Village> findByIdAndConsultantId(Long id, Long consultantId);

    boolean existsByConsultantIdAndNameIgnoreCaseAndTalukaIgnoreCaseAndDistrictIgnoreCase(
            Long consultantId, String name, String taluka, String district);

    @Query("""
            select new com.agriconnect.village.VillageDto(v.id, v.name, v.taluka, v.district,
                (select count(f) from Farmer f where f.village = v and f.user.active = true))
            from Village v
            where v.consultantId = :consultantId
            order by lower(v.name)
            """)
    List<VillageDto> list(Long consultantId);

    @Query("select count(f) > 0 from Farmer f where f.village.id = :villageId")
    boolean isUsed(Long villageId);
}
