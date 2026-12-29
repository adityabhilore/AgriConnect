package com.agriconnect.payment;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.agriconnect.farmer.Balance;
import com.agriconnect.payment.AccountDtos.AccountDto;
import com.agriconnect.payment.AccountDtos.AccountSummary;
import com.agriconnect.payment.AccountDtos.PaymentRequest;
import com.agriconnect.payment.AccountDtos.VoidRequest;
import com.agriconnect.security.CurrentUser;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
class AccountController {

    private final AccountService accounts;

    @GetMapping("/accounts")
    List<AccountSummary> list(@AuthenticationPrincipal CurrentUser me,
            @RequestParam(required = false) Balance.Status status,
            @RequestParam(required = false) Long villageId) {
        return accounts.list(me.id(), status, villageId);
    }

    @GetMapping("/farmers/{farmerId}/account")
    AccountDto get(@AuthenticationPrincipal CurrentUser me, @PathVariable Long farmerId) {
        return accounts.get(me.id(), farmerId);
    }

    @PostMapping("/farmers/{farmerId}/payments")
    @ResponseStatus(HttpStatus.CREATED)
    AccountDto addPayment(@AuthenticationPrincipal CurrentUser me, @PathVariable Long farmerId,
            @Valid @RequestBody PaymentRequest body) {
        return accounts.addPayment(me.id(), farmerId, body);
    }

    @GetMapping("/farmers/{farmerId}/payments/{paymentId}/photo")
    ResponseEntity<byte[]> photo(@AuthenticationPrincipal CurrentUser me, @PathVariable Long farmerId,
            @PathVariable Long paymentId) {
        PaymentPhotos.Photo photo = accounts.photo(me.id(), farmerId, paymentId);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(photo.type())).body(photo.data());
    }

    @PostMapping("/farmers/{farmerId}/payments/{paymentId}/void")
    AccountDto voidPayment(@AuthenticationPrincipal CurrentUser me, @PathVariable Long farmerId,
            @PathVariable Long paymentId, @Valid @RequestBody VoidRequest body) {
        return accounts.voidPayment(me.id(), farmerId, paymentId, body.reason());
    }
}
