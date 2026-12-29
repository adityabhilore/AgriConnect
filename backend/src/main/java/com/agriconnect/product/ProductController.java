package com.agriconnect.product;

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
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
class ProductController {

    record ProductRequest(
            @NotBlank @Size(max = 150) String name,
            @NotBlank @Size(max = 60) String type,
            Unit defaultUnit,
            Boolean active) {
    }

    record ProductDto(Long id, String name, String type, Unit defaultUnit, boolean active) {
        static ProductDto of(Product p) {
            return new ProductDto(p.getId(), p.getName(), p.getType(), p.getDefaultUnit(), p.isActive());
        }
    }

    private final ProductRepository products;

    /** The whole list, so the visit form can search and match spoken names without a round trip. */
    @GetMapping
    List<ProductDto> list(@AuthenticationPrincipal CurrentUser me) {
        return products.findByConsultantIdOrderByName(me.id()).stream().map(ProductDto::of).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ProductDto create(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody ProductRequest body) {
        Product product = new Product();
        product.setConsultantId(me.id());
        return save(product, body);
    }

    @PutMapping("/{id}")
    ProductDto update(@AuthenticationPrincipal CurrentUser me, @PathVariable Long id,
            @Valid @RequestBody ProductRequest body) {
        return save(products.findByIdAndConsultantId(id, me.id())
                .orElseThrow(() -> ApiException.notFound("Product")), body);
    }

    private ProductDto save(Product product, ProductRequest body) {
        String name = Text.clean(body.name());
        products.findByConsultantIdAndNameIgnoreCase(product.getConsultantId(), name)
                .filter(existing -> !existing.getId().equals(product.getId()))
                .ifPresent(existing -> {
                    throw ApiException.conflict(existing.getName() + " is already in your product list");
                });
        product.setName(name);
        product.setType(ProductTypes.clean(body.type(), products.typesOf(product.getConsultantId())));
        product.setDefaultUnit(body.defaultUnit());
        if (body.active() != null) {
            product.setActive(body.active());
        }
        return ProductDto.of(products.save(product));
    }
}
