package com.genapp.service;

import java.util.List;
import org.springframework.http.HttpStatus;

/** A business failure carrying the legacy CA-RETURN-CODE. */
public class GenAppException extends RuntimeException {
    private final String returnCode;
    private final HttpStatus status;
    private final List<String> details;

    public GenAppException(String returnCode, HttpStatus status, String message, List<String> details) {
        super(message);
        this.returnCode = returnCode;
        this.status = status;
        this.details = details;
    }

    public static GenAppException notFound() {
        return new GenAppException("01", HttpStatus.NOT_FOUND, "No data was returned.", List.of());
    }

    public static GenAppException changed() {
        return new GenAppException("02", HttpStatus.CONFLICT,
                "This policy was changed by someone else. Inquire again and repeat your change.", List.of());
    }

    public static GenAppException customerMissing() {
        return new GenAppException("70", HttpStatus.UNPROCESSABLE_ENTITY, "Customer does not exist", List.of());
    }

    public static GenAppException invalid(List<String> details) {
        return new GenAppException("98", HttpStatus.BAD_REQUEST, "Please check the highlighted fields", details);
    }

    public static GenAppException unknownRequest(String message) {
        return new GenAppException("99", HttpStatus.BAD_REQUEST, message, List.of());
    }

    public String getReturnCode() { return returnCode; }
    public HttpStatus getStatus() { return status; }
    public List<String> getDetails() { return details; }
}
