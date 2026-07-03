package com.luma.config;

import com.luma.service.QdrantUnavailableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

/**
 * Translates domain-level infrastructure exceptions into HTTP statuses so the
 * desktop UI can render a degraded state without a 500 bubble.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(QdrantUnavailableException.class)
    public ResponseEntity<Map<String, Object>> handleQdrantDown(QdrantUnavailableException ex) {
        log.warn("Vector operation rejected: {}", ex.getMessage());
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of(
                        "status", "qdrant_unavailable",
                        "message", ex.getMessage(),
                        "retryable", true
                ));
    }
}