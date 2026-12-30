package com.agriconnect.common;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.time.LocalDate;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

/** Catches a wrongly typed year, such as 0026 or 20260. A visit planned for such a day would never come up again. */
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = SensibleDate.Validator.class)
public @interface SensibleDate {

    String message() default "Check the year of this date";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<SensibleDate, LocalDate> {

        private static final int YEARS_BACK = 10;
        private static final int YEARS_AHEAD = 3;

        @Override
        public boolean isValid(LocalDate date, ConstraintValidatorContext context) {
            LocalDate today = LocalDate.now();
            return date == null
                    || date.isAfter(today.minusYears(YEARS_BACK)) && date.isBefore(today.plusYears(YEARS_AHEAD));
        }
    }
}
