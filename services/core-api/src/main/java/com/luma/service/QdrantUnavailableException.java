package com.luma.service;

/**
 * Raised when Qdrant is not reachable at request time. Spring responders
 * translate it to HTTP 503 so the desktop UI can show a degraded state
 * instead of failing the whole Core API startup when Qdrant is down.
 */
public class QdrantUnavailableException extends RuntimeException {
    public QdrantUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }

    public QdrantUnavailableException(String message) {
        super(message);
    }
}