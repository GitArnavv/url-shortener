package com.engineeringdigest.url_shortener.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record CreateUrlRequest(
        @NotBlank(message = "URL is required")
        @Size(max = 2048, message = "URL must not exceed 2048 characters")
        String originalUrl,

        @Pattern(regexp = "^$|^[a-zA-Z0-9_-]{3,32}$", message = "Alias must be 3 to 32 alphanumeric, hyphen, or underscore characters")
        String customAlias,

        Instant expiresAt
) {
}
