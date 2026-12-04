package com.engineeringdigest.url_shortener.security;

import com.engineeringdigest.url_shortener.entity.User;

public record UserPrincipal(Long id, String name, String email) {
    public static UserPrincipal from(User user) {
        return new UserPrincipal(user.getId(), user.getName(), user.getEmail());
    }
}
