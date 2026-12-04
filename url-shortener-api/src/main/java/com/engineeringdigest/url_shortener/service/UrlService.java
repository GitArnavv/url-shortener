package com.engineeringdigest.url_shortener.service;

import com.engineeringdigest.url_shortener.dto.CreateUrlRequest;
import com.engineeringdigest.url_shortener.dto.UrlResponse;
import com.engineeringdigest.url_shortener.entity.Url;
import com.engineeringdigest.url_shortener.entity.User;
import com.engineeringdigest.url_shortener.exception.BadRequestException;
import com.engineeringdigest.url_shortener.exception.ConflictException;
import com.engineeringdigest.url_shortener.exception.ForbiddenException;
import com.engineeringdigest.url_shortener.exception.UrlExpiredException;
import com.engineeringdigest.url_shortener.exception.UrlNotFoundException;
import com.engineeringdigest.url_shortener.repository.UrlRepository;
import com.engineeringdigest.url_shortener.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URISyntaxException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
public class UrlService {

    private static final String BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
    private static final int SHORT_CODE_LENGTH = 7;
    private static final int MAX_GENERATION_ATTEMPTS = 10;
    private static final Set<String> RESERVED_ALIASES = Set.of("api", "login", "signup", "error");

    private final SecureRandom secureRandom = new SecureRandom();
    private final UrlRepository urlRepository;
    private final UserRepository userRepository;
    private final String baseUrl;

    public UrlService(
            UrlRepository urlRepository,
            UserRepository userRepository,
            @Value("${app.base-url}") String baseUrl) {
        this.urlRepository = urlRepository;
        this.userRepository = userRepository;
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
    }

    @Transactional
    public UrlResponse create(CreateUrlRequest request, Long userId) {
        String originalUrl = validateHttpUrl(request.originalUrl());

        if (request.expiresAt() != null && !request.expiresAt().isAfter(Instant.now())) {
            throw new BadRequestException("Expiration must be in the future");
        }

        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new UrlNotFoundException("User not found"));

        String shortCode = resolveShortCode(request.customAlias());
        Url url = new Url(shortCode, originalUrl, request.expiresAt(), owner);
        Url saved = urlRepository.save(url);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<UrlResponse> listForUser(Long userId) {
        return urlRepository.findAllByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public void delete(Long id, Long userId) {
        Url url = urlRepository.findById(id)
                .orElseThrow(() -> new UrlNotFoundException("URL not found"));

        if (!url.getUser().getId().equals(userId)) {
            throw new ForbiddenException("You do not have permission to delete this URL");
        }

        urlRepository.delete(url);
    }

    @Transactional
    public String resolveAndTrack(String shortCode) {
        Url url = urlRepository.findByShortCode(shortCode)
                .orElseThrow(() -> new UrlNotFoundException("Short URL not found"));

        if (url.isExpired()) {
            throw new UrlExpiredException("Short URL has expired");
        }

        urlRepository.incrementClickCount(url.getId());
        return url.getOriginalUrl();
    }

    private String validateHttpUrl(String rawUrl) {
        String trimmed = rawUrl == null ? "" : rawUrl.trim();
        try {
            URI uri = new URI(trimmed);
            String scheme = uri.getScheme();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
                throw new BadRequestException("Invalid URL");
            }
            if (uri.getHost() == null || uri.getHost().isBlank()) {
                throw new BadRequestException("Invalid URL");
            }
            return trimmed;
        } catch (URISyntaxException e) {
            throw new BadRequestException("Invalid URL");
        }
    }

    private String resolveShortCode(String customAlias) {
        if (customAlias != null && !customAlias.trim().isEmpty()) {
            String alias = customAlias.trim();
            if (RESERVED_ALIASES.contains(alias.toLowerCase())) {
                throw new ConflictException("Alias already in use");
            }
            if (urlRepository.existsByShortCode(alias)) {
                throw new ConflictException("Alias already in use");
            }
            return alias;
        }

        for (int attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
            String candidate = randomBase62();
            if (!urlRepository.existsByShortCode(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Failed to generate unique short code");
    }

    private String randomBase62() {
        StringBuilder sb = new StringBuilder(SHORT_CODE_LENGTH);
        for (int i = 0; i < SHORT_CODE_LENGTH; i++) {
            sb.append(BASE62.charAt(secureRandom.nextInt(BASE62.length())));
        }
        return sb.toString();
    }

    private UrlResponse toResponse(Url url) {
        return new UrlResponse(
                url.getId(),
                url.getShortCode(),
                baseUrl + "/" + url.getShortCode(),
                url.getOriginalUrl(),
                url.getClickCount(),
                url.getCreatedAt(),
                url.getExpiresAt(),
                !url.isExpired()
        );
    }
}
