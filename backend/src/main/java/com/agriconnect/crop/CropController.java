package com.agriconnect.crop;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.agriconnect.common.ApiException;
import com.agriconnect.common.Text;
import com.agriconnect.security.CurrentUser;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

/** Changing a fee here applies to new agreements only; agreed fees stay as they were. */
@RestController
@RequestMapping("/api/crops")
@RequiredArgsConstructor
class CropController {

    record CropRequest(
            @NotBlank @Size(max = 100) String name,
            @NotNull @PositiveOrZero @Digits(integer = 7, fraction = 2) BigDecimal feePerAcre,
            Boolean active,
            @Size(max = 100) List<@Size(max = 100) String> varieties) {
    }

    record CropDto(Long id, String name, BigDecimal feePerAcre, boolean active, List<String> varieties,
            long farmerCount, BigDecimal acres) {
        static CropDto of(Crop c, Grown grown) {
            return new CropDto(c.getId(), c.getName(), c.getFeePerAcre(), c.isActive(), c.getVarieties(),
                    grown == null ? 0 : grown.farmers(), grown == null ? BigDecimal.ZERO : grown.acres());
        }
    }

    /** What active farmers grow of a crop now */
    record Grown(Long cropId, long farmers, BigDecimal acres) {
    }

    private final CropRepository crops;
    private final JdbcClient jdbc;

    /** Includes inactive crops; the panel hides those from its dropdowns. */
    @GetMapping
    List<CropDto> list(@AuthenticationPrincipal CurrentUser me) {
        Map<Long, Grown> grown = grown(me.id());
        return crops.findByConsultantIdOrderByName(me.id()).stream()
                .map(c -> CropDto.of(c, grown.get(c.getId()))).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    CropDto create(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody CropRequest body) {
        Crop crop = new Crop();
        crop.setConsultantId(me.id());
        return save(crop, body);
    }

    @PutMapping("/{id}")
    CropDto update(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @Valid @RequestBody CropRequest body) {
        return save(crops.findByIdAndConsultantId(id, me.id()).orElseThrow(() -> ApiException.notFound("Crop")), body);
    }

    private CropDto save(Crop crop, CropRequest body) {
        String name = Text.clean(body.name());
        if (!name.equalsIgnoreCase(crop.getName())
                && crops.existsByConsultantIdAndNameIgnoreCase(crop.getConsultantId(), name)) {
            throw ApiException.conflict(name + " is already in your crop list");
        }
        crop.setName(name);
        crop.setFeePerAcre(body.feePerAcre());
        if (body.active() != null) {
            crop.setActive(body.active());
        }
        if (body.varieties() != null) {
            crop.setVarieties(List.of());
            body.varieties().forEach(crop::variety); // drops blanks and repeats
        }
        crops.save(crop);
        return CropDto.of(crop, grown(crop.getConsultantId()).get(crop.getId()));
    }

    private Map<Long, Grown> grown(Long consultantId) {
        return jdbc.sql("""
                select p.crop_id, count(distinct f.id) as farmers, sum(p.area_acres) as acres
                from plots p join farmers f on f.id = p.farmer_id join users u on u.id = f.user_id
                where f.consultant_id = :id and p.active and u.active
                group by p.crop_id
                """)
                .param("id", consultantId)
                .query(Grown.class).list().stream()
                .collect(Collectors.toMap(Grown::cropId, g -> g));
    }
}
