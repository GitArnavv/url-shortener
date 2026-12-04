package com.engineeringdigest.url_shortener.service;

import com.engineeringdigest.url_shortener.dto.AuthResponse;
import com.engineeringdigest.url_shortener.dto.LoginRequest;
import com.engineeringdigest.url_shortener.dto.RefreshTokenRequest;
import com.engineeringdigest.url_shortener.dto.SignupRequest;
import com.engineeringdigest.url_shortener.dto.UserResponse;
import com.engineeringdigest.url_shortener.entity.User;
import com.engineeringdigest.url_shortener.exception.ConflictException;
import com.engineeringdigest.url_shortener.exception.InvalidCredentialsException;
import com.engineeringdigest.url_shortener.repository.UserRepository;
import com.engineeringdigest.url_shortener.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public UserResponse signup(SignupRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("Email already registered");
        }

        User user = new User(
                request.name().trim(),
                normalizedEmail,
                passwordEncoder.encode(request.password())
        );
        User saved = userRepository.save(user);
        return new UserResponse(saved.getId(), saved.getName(), saved.getEmail());
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse refresh(RefreshTokenRequest request) {
        Long userId = jwtService.extractUserIdIfValidRefreshToken(request.refreshToken());
        if (userId == null) {
            throw new InvalidCredentialsException("Invalid or expired refresh token");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new InvalidCredentialsException("Invalid or expired refresh token"));

        return issueTokens(user);
    }

    private AuthResponse issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);
        return new AuthResponse(
                accessToken,
                refreshToken,
                new UserResponse(user.getId(), user.getName(), user.getEmail())
        );
    }
}
