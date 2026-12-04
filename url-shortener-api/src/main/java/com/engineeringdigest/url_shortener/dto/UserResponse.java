package com.engineeringdigest.url_shortener.dto;

public record UserResponse(
        Long id,
        String name,
        String email
) {
}
