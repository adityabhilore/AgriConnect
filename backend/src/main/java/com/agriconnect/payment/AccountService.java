package com.agriconnect.payment;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.agriconnect.common.ApiException;
import com.agriconnect.common.Text;
import com.agriconnect.farmer.Balance;
import com.agriconnect.farmer.BalanceReader;
import com.agriconnect.farmer.Farmer;
import com.agriconnect.farmer.FarmerRepository;
import com.agriconnect.farmer.FeeAgreementRepository;
import com.agriconnect.payment.AccountDtos.AccountDto;
import com.agriconnect.payment.AccountDtos.AccountSummary;
import com.agriconnect.payment.AccountDtos.AgreementDto;
import com.agriconnect.payment.AccountDtos.PaymentDto;
import com.agriconnect.payment.AccountDtos.PaymentRequest;

import lombok.RequiredArgsConstructor;

@Service
@Transactional
@RequiredArgsConstructor
public class AccountService {

    private final FarmerRepository farmers;
    private final FeeAgreementRepository agreements;
    private final PaymentRepository payments;
    private final BalanceReader balances;
    private final PaymentPhotos photos;
    private final JdbcClient jdbc;
    private final Clock clock;

    @Transactional(readOnly = true)
    public AccountDto get(Long consultantId, Long farmerId) {
        return account(farmers.findByIdAndConsultantId(farmerId, consultantId)
                .orElseThrow(() -> ApiException.notFound("Farmer")));
    }

    @Transactional(readOnly = true)
    public AccountDto getByUser(Long userId) {
        AccountDto all = account(farmers.findByUserId(userId).orElseThrow(() -> ApiException.notFound("Farmer")));
        // The farmer sees what counts, not the consultant's corrected mistakes
        return new AccountDto(all.balance(),
                all.agreements().stream().filter(a -> !a.cancelled()).toList(),
                all.payments().stream().filter(p -> !p.voided()).toList());
    }

    /** All farmers' balances, largest outstanding first. */
    @Transactional(readOnly = true)
    public List<AccountSummary> list(Long consultantId, Balance.Status status, Long villageId) {
        return jdbc.sql("""
                select b.*, u.full_name, u.mobile, v.name as village_name,
                       array(select distinct c.name from plots p join crops c on c.id = p.crop_id
                             where p.farmer_id = f.id and p.active order by c.name) as crops,
                       (select coalesce(sum(area_acres), 0) from plots
                        where farmer_id = f.id and active) as acres
                from farmer_balances b
                join farmers f on f.id = b.farmer_id
                join users u on u.id = f.user_id
                join villages v on v.id = f.village_id
                where b.consultant_id = :consultantId
                  and (u.active or b.outstanding <> 0)
                  and (cast(:status as varchar) is null or b.status = :status)
                  and (cast(:villageId as bigint) is null or f.village_id = :villageId)
                order by b.outstanding desc, lower(u.full_name)
                """)
                .param("consultantId", consultantId)
                .param("status", status == null ? null : status.name())
                .param("villageId", villageId)
                .query((rs, row) -> new AccountSummary(rs.getLong("farmer_id"), rs.getString("full_name"),
                        rs.getString("mobile"), rs.getString("village_name"),
                        List.of((String[]) rs.getArray("crops").getArray()), rs.getBigDecimal("acres"),
                        BalanceReader.map(rs)))
                .list();
    }

    public AccountDto addPayment(Long consultantId, Long farmerId, PaymentRequest request) {
        Farmer farmer = lock(consultantId, farmerId);
        if (request.paidOn().isAfter(LocalDate.now(clock))) {
            throw ApiException.badRequest("Payment date cannot be in the future");
        }
        if (payments.justSaved(farmerId, request.amount(), request.paidOn(), request.method().name(),
                Text.clean(request.reference()), Text.clean(request.note()))) {
            throw ApiException.conflict("This payment was already saved a moment ago."
                    + " If the farmer paid the same amount once more, write that in the note.");
        }
        BigDecimal outstanding = balances.of(farmerId).outstanding();
        if (request.amount().compareTo(outstanding) > 0) {
            throw ApiException.badRequest("Amount is more than the outstanding ₹"
                    + outstanding.max(BigDecimal.ZERO).toPlainString());
        }
        Payment payment = new Payment();
        payment.setFarmer(farmer);
        payment.setAmount(request.amount());
        payment.setPaidOn(request.paidOn());
        payment.setMethod(request.method());
        payment.setReference(Text.clean(request.reference()));
        payment.setNote(Text.clean(request.note()));
        if (request.photo() != null && !request.photo().isBlank()) {
            byte[] photo = PaymentPhotos.decode(request.photo());
            payment.setPhotoType(PaymentPhotos.typeOf(photo));
            photos.save(payments.saveAndFlush(payment).getId(), photo);
        }
        payments.save(payment);
        return account(farmer);
    }

    @Transactional(readOnly = true)
    public PaymentPhotos.Photo photo(Long consultantId, Long farmerId, Long paymentId) {
        if (farmers.findByIdAndConsultantId(farmerId, consultantId).isEmpty()) {
            throw ApiException.notFound("Farmer");
        }
        return payments.findByIdAndFarmerId(paymentId, farmerId)
                .filter(p -> p.getPhotoType() != null)
                .map(p -> new PaymentPhotos.Photo(p.getPhotoType(), photos.read(p.getId())))
                .orElseThrow(() -> ApiException.notFound("Photo"));
    }

    public AccountDto voidPayment(Long consultantId, Long farmerId, Long paymentId, String reason) {
        Farmer farmer = lock(consultantId, farmerId);
        Payment payment = payments.findByIdAndFarmerId(paymentId, farmerId)
                .orElseThrow(() -> ApiException.notFound("Payment"));
        if (payment.getVoidedAt() != null) {
            throw ApiException.conflict("This payment is already cancelled");
        }
        payment.setVoidedAt(clock.instant());
        payment.setVoidReason(Text.clean(reason));
        return account(farmer);
    }

    private Farmer lock(Long consultantId, Long farmerId) {
        return farmers.lock(farmerId, consultantId).orElseThrow(() -> ApiException.notFound("Farmer"));
    }

    private AccountDto account(Farmer farmer) {
        Long id = farmer.getId();
        return new AccountDto(balances.of(id),
                agreements.findByFarmerIdOrderByStartDateDescIdDesc(id).stream()
                        .map(a -> new AgreementDto(a.getId(), a.getCropName(), a.getAreaAcres(), a.getFeePerAcre(),
                                a.getTotalFee(), a.getStartDate(), a.getEndDate(), a.isCancelled()))
                        .toList(),
                payments.findByFarmerIdOrderByPaidOnDescIdDesc(id).stream()
                        .map(p -> new PaymentDto(p.getId(), p.getAmount(), p.getPaidOn(), p.getMethod(),
                                p.getReference(), p.getNote(), p.getVoidedAt() != null, p.getVoidReason(),
                                p.getPhotoType() != null))
                        .toList());
    }
}
