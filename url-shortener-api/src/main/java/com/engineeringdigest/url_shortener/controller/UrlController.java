package com.engineeringdigest.url_shortener.controller;

import com.engineeringdigest.url_shortener.dto.CreateUrlRequest;
import com.engineeringdigest.url_shortener.dto.UrlResponse;
import com.engineeringdigest.url_shortener.security.UserPrincipal;
import com.engineeringdigest.url_shortener.service.UrlService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/urls")
public class UrlController {

    private final UrlService urlService;

    public UrlController(UrlService urlService) {
        this.urlService = urlService;
    }

    @PostMapping
    public ResponseEntity<UrlResponse> create(
            @Valid @RequestBody CreateUrlRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        UrlResponse response = urlService.create(request, principal.id());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public List<UrlResponse> list(@AuthenticationPrincipal UserPrincipal principal) {
        return urlService.listForUser(principal.id());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        urlService.delete(id, principal.id());
        return ResponseEntity.noContent().build();
    }
}
