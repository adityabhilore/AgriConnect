package com.agriconnect.payment;

import java.util.Base64;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import com.agriconnect.common.ApiException;

import lombok.RequiredArgsConstructor;

/** Pictures of receipts and UPI screens, kept in the database. */
@Component
@RequiredArgsConstructor
public class PaymentPhotos {

    public record Photo(String type, byte[] data) {
    }

    private final JdbcClient jdbc;

    static byte[] decode(String base64) {
        try {
            return Base64.getDecoder().decode(base64);
        } catch (IllegalArgumentException e) {
            throw notAPicture();
        }
    }

    /** Decided by the first bytes of the file, never by what the sender claims it is. */
    static String typeOf(byte[] data) {
        if (startsWith(data, 0, 0xFF, 0xD8, 0xFF)) {
            return "image/jpeg";
        }
        if (startsWith(data, 0, 0x89, 'P', 'N', 'G')) {
            return "image/png";
        }
        if (startsWith(data, 0, 'R', 'I', 'F', 'F') && startsWith(data, 8, 'W', 'E', 'B', 'P')) {
            return "image/webp";
        }
        throw notAPicture();
    }

    void save(Long paymentId, byte[] data) {
        jdbc.sql("insert into payment_photos (payment_id, data) values (:id, :data)")
                .param("id", paymentId).param("data", data).update();
    }

    byte[] read(Long paymentId) {
        return jdbc.sql("select data from payment_photos where payment_id = :id")
                .param("id", paymentId).query((rs, row) -> rs.getBytes(1)).single();
    }

    private static boolean startsWith(byte[] data, int from, int... expected) {
        if (data.length < from + expected.length) {
            return false;
        }
        for (int i = 0; i < expected.length; i++) {
            if ((data[from + i] & 0xFF) != expected[i]) {
                return false;
            }
        }
        return true;
    }

    private static ApiException notAPicture() {
        return ApiException.badRequest("Choose a JPG, PNG or WebP picture");
    }
}
