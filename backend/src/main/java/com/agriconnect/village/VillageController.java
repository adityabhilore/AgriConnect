package com.agriconnect.village;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.agriconnect.common.ApiException;
import com.agriconnect.common.Text;
import com.agriconnect.security.CurrentUser;
import com.agriconnect.weather.WeatherService;
import com.agriconnect.weather.WeatherService.Source;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/villages")
@RequiredArgsConstructor
class VillageController {

    record VillageRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 100) String taluka,
            @Size(max = 100) String district) {
    }

    private final VillageRepository villages;
    private final WeatherService weather;

    @GetMapping
    List<VillageDto> list(@AuthenticationPrincipal CurrentUser me) {
        return villages.list(me.id()).stream().map(this::withWeather).toList();
    }

    /** Names in the list of villages that are written almost like this one */
    @GetMapping("/similar")
    List<String> similar(@RequestParam @Size(max = 100) String name, @RequestParam(defaultValue = "") @Size(max = 100) String taluka,
            @RequestParam(defaultValue = "") @Size(max = 100) String district) {
        return weather.similar(name, taluka, district);
    }

    private VillageDto withWeather(VillageDto v) {
        Source source = weather.sourceFor(v.name(), v.taluka(), v.district());
        return v.withWeather(source.place(), source.village());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    VillageDto create(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody VillageRequest body) {
        Village village = new Village();
        village.setConsultantId(me.id());
        return save(village, body);
    }

    @PutMapping("/{id}")
    VillageDto update(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @Valid @RequestBody VillageRequest body) {
        return save(find(me, id), body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id) {
        Village village = find(me, id);
        if (villages.isUsed(id)) {
            throw ApiException.conflict("This village has farmers, so it cannot be deleted");
        }
        villages.delete(village);
    }

    private Village find(CurrentUser me, Long id) {
        return villages.findByIdAndConsultantId(id, me.id()).orElseThrow(() -> ApiException.notFound("Village"));
    }

    private VillageDto save(Village village, VillageRequest body) {
        String name = Text.clean(body.name());
        String taluka = Text.cleanOrEmpty(body.taluka());
        String district = Text.cleanOrEmpty(body.district());
        boolean renamed = !(name.equalsIgnoreCase(village.getName()) && taluka.equalsIgnoreCase(village.getTaluka())
                && district.equalsIgnoreCase(village.getDistrict()));
        if (renamed && villages.existsByConsultantIdAndNameIgnoreCaseAndTalukaIgnoreCaseAndDistrictIgnoreCase(
                village.getConsultantId(), name, taluka, district)) {
            throw ApiException.conflict("This village is already in your list");
        }
        village.setName(name);
        village.setTaluka(taluka);
        village.setDistrict(district);
        Long id = villages.save(village).getId();
        return villages.list(village.getConsultantId()).stream()
                .filter(v -> v.id().equals(id)).findFirst().map(this::withWeather).orElseThrow();
    }
}
