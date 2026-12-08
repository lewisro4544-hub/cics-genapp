package com.genapp.api;

import com.genapp.service.GenAppException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/** Turns failures into {returnCode, message, details} with the legacy return code. */
@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger LOG = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(GenAppException.class)
    public ResponseEntity<Map<String, Object>> business(GenAppException e) {
        return body(e.getStatus(), e.getReturnCode(), e.getMessage(), e.getDetails());
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            HttpMediaTypeNotSupportedException.class})
    public ResponseEntity<Map<String, Object>> malformed(Exception e) {
        return body(HttpStatus.BAD_REQUEST, "98", "The request is not valid",
                List.of("Numbers must be whole numbers and the body must be JSON"));
    }

    @ExceptionHandler({NoHandlerFoundException.class, NoResourceFoundException.class,
            HttpRequestMethodNotSupportedException.class})
    public ResponseEntity<Map<String, Object>> unknown(Exception e) {
        return body(HttpStatus.NOT_FOUND, "99", "Request not recognised", List.of());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> failure(Exception e) {
        LOG.error("Request failed", e);
        return body(HttpStatus.INTERNAL_SERVER_ERROR, "90", "The request could not be completed", List.of());
    }

    private static ResponseEntity<Map<String, Object>> body(HttpStatus status, String returnCode, String message,
                                                            List<String> details) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("returnCode", returnCode);
        out.put("message", message);
        out.put("details", details);
        return ResponseEntity.status(status).body(out);
    }
}
