package com.agriconnect.common;

import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import jakarta.persistence.EntityNotFoundException;
import lombok.extern.slf4j.Slf4j;

/** Every error leaves the API as a ProblemDetail; clients show its "detail". */
@Slf4j
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    private static final String CHECK_VIOLATION = "23514";

    @ExceptionHandler(ApiException.class)
    ProblemDetail handleApi(ApiException ex) {
        return ProblemDetail.forStatusAndDetail(ex.getStatus(), ex.getMessage());
    }

    /** Two people changed the same record at the same moment, or one deleted what the other was saving. */
    @ExceptionHandler({OptimisticLockingFailureException.class, EntityNotFoundException.class})
    ProblemDetail handleChangedMeanwhile(RuntimeException ex) {
        log.warn("Changed at the same moment: {}", ex.getMessage());
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                "Somebody else changed or deleted this a moment ago. Open it again and check.");
    }

    @ExceptionHandler(Exception.class)
    ProblemDetail handleUnexpected(Exception ex) {
        SQLException refused = refusedByDatabase(ex);
        if (refused != null) {
            log.warn("Refused by the database: {}", refused.getMessage());
            return refused.getSQLState().startsWith("23") && !refused.getSQLState().equals(CHECK_VIOLATION)
                    ? ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,
                            "This record already exists or is used by other records")
                    : ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                            "One of the values cannot be saved. Check the dates, times, numbers and text.");
        }
        log.error("Unexpected error", ex);
        return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR,
                "Something went wrong. Please try again.");
    }

    /**
     * The database's own answer when it does not accept the data: a value it cannot store (class 22) or a broken
     * rule (class 23). It arrives in different wrappers, depending on whether it came while saving or at the end.
     */
    private static SQLException refusedByDatabase(Throwable ex) {
        for (Throwable t = ex; t != null; t = t.getCause()) {
            if (t instanceof SQLException sql && sql.getSQLState() != null
                    && (sql.getSQLState().startsWith("22") || sql.getSQLState().startsWith("23"))) {
                return sql;
            }
        }
        return null;
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
            HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(e -> errors.putIfAbsent(e.getField(), e.getDefaultMessage()));
        ex.getBindingResult().getGlobalErrors()
                .forEach(e -> errors.putIfAbsent(e.getObjectName(), e.getDefaultMessage()));
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "Please check the highlighted fields");
        problem.setProperty("errors", errors);
        return handleExceptionInternal(ex, problem, headers, status, request);
    }
}
