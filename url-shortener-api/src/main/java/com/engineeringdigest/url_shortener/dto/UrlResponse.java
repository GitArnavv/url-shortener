package com.engineeringdigest.url_shortener.dto;

import java.time.Instant;

public record UrlResponse(
        Long id,
        String shortCode,
        String shortUrl,
        String originalUrl,
        long clickCount,
        Instant createdAt,
        Instant expiresAt,
        boolean active
) {
}
