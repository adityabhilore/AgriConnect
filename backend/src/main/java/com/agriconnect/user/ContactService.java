package com.agriconnect.user;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;

import lombok.RequiredArgsConstructor;

/** The number of the consultant that farmers see in their app. */
@Service
@RequiredArgsConstructor
public class ContactService {

    /** @param mobile empty while the consultant shows no number */
    public record ContactDto(String name, String mobile) {
        static ContactDto of(AppUser consultant) {
            return new ContactDto(consultant.getFullName(), consultant.getContactMobile());
        }
    }

    private final UserRepository users;

    public ContactDto get(Long consultantId) {
        return ContactDto.of(users.findById(consultantId).orElseThrow());
    }

    public ContactDto forFarmer(Long farmerUserId) {
        return ContactDto.of(users.findConsultantOfFarmer(farmerUserId)
                .orElseThrow(() -> ApiException.notFound("Farmer")));
    }

    @Transactional
    public ContactDto set(Long consultantId, String mobile) {
        AppUser consultant = users.findById(consultantId).orElseThrow();
        consultant.setContactMobile(mobile == null || mobile.isEmpty() ? null : mobile);
        return ContactDto.of(consultant);
    }
}
