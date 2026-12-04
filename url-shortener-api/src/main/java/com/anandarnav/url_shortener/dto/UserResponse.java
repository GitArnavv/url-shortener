package com.anandarnav.url_shortener.dto;

public record UserResponse(
        Long id,
        String name,
        String email
) {
}
