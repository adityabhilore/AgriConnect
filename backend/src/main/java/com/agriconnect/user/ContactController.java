package com.agriconnect.user;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.agriconnect.security.CurrentUser;
import com.agriconnect.user.ContactService.ContactDto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;

/** The consultant chooses the number that farmers can call. */
@RestController
@RequestMapping("/api/contact")
@RequiredArgsConstructor
class ContactController {

    record ContactRequest(
            @Pattern(regexp = "([6-9]\\d{9})?", message = "Enter a 10 digit mobile number") String mobile) {
    }

    private final ContactService contact;

    @GetMapping
    ContactDto get(@AuthenticationPrincipal CurrentUser me) {
        return contact.get(me.id());
    }

    @PutMapping
    ContactDto set(@AuthenticationPrincipal CurrentUser me, @Valid @RequestBody ContactRequest body) {
        return contact.set(me.id(), body.mobile());
    }
}
