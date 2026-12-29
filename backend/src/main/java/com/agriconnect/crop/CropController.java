package com.agriconnect.crop;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.http.HttpStatus;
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

    record CropDto(Long id, String name, BigDecimal feePerAcre, boolean active, List<String> varieties) {
        static CropDto of(Crop c) {
            return new CropDto(c.getId(), c.getName(), c.getFeePerAcre(), c.isActive(), c.getVarieties());
        }
    }

    private final CropRepository crops;

    /** Includes inactive crops; the panel hides those from its dropdowns. */
    @GetMapping
    List<CropDto> list(@AuthenticationPrincipal CurrentUser me) {
        return crops.findByConsultantIdOrderByName(me.id()).stream().map(CropDto::of).toList();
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
        return CropDto.of(crops.save(crop));
    }
}
