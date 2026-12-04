package com.engineeringdigest.url_shortener;

import com.engineeringdigest.url_shortener.entity.Url;
import com.engineeringdigest.url_shortener.entity.User;
import com.engineeringdigest.url_shortener.repository.UrlRepository;
import com.engineeringdigest.url_shortener.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class UrlShortenerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UrlRepository urlRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        urlRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void authSignupLoginRefreshAndUnauthorizedGuard() throws Exception {
        mockMvc.perform(get("/api/urls"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));

        String signupBody = objectMapper.writeValueAsString(Map.of(
                "name", "Alice",
                "email", "alice@example.com",
                "password", "password123"
        ));

        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("alice@example.com"))
                .andExpect(jsonPath("$.name").value("Alice"));

        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody))
                .andExpect(status().isConflict());

        String loginBody = objectMapper.writeValueAsString(Map.of(
                "email", "alice@example.com",
                "password", "password123"
        ));

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.email").value("alice@example.com"))
                .andReturn();

        JsonNode loginJson = objectMapper.readTree(loginResult.getResponse().getContentAsString());
        String refreshToken = loginJson.get("refreshToken").asText();

        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", refreshToken))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("alice@example.com"));
    }

    @Test
    void urlCreationCustomAliasCollisionAndValidation() throws Exception {
        String token = signupAndLogin("Bob", "bob@example.com");

        mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("originalUrl", "ftp://invalid.example.com"))))
                .andExpect(status().isBadRequest());

        MvcResult created = mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("originalUrl", "https://example.com/docs"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.shortCode").isNotEmpty())
                .andExpect(jsonPath("$.active").value(true))
                .andReturn();

        JsonNode createdJson = objectMapper.readTree(created.getResponse().getContentAsString());
        assertThat(createdJson.get("shortCode").asText()).hasSize(7);

        mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "originalUrl", "https://example.com/custom",
                                "customAlias", "my-link"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.shortCode").value("my-link"));

        mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "originalUrl", "https://example.com/other",
                                "customAlias", "my-link"
                        ))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Alias already in use"));
    }

    @Test
    void redirectIncrementsClicksAndHandlesExpiredOrUnknown() throws Exception {
        String token = signupAndLogin("Carol", "carol@example.com");

        MvcResult created = mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "originalUrl", "https://example.com/target",
                                "customAlias", "track-me"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        long id = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/track-me"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", "https://example.com/target"));

        Url updated = urlRepository.findById(id).orElseThrow();
        assertThat(updated.getClickCount()).isEqualTo(1L);

        mockMvc.perform(get("/unknown-code-999"))
                .andExpect(status().isNotFound());

        User owner = userRepository.findByEmailIgnoreCase("carol@example.com").orElseThrow();
        urlRepository.save(new Url("expired-1", "https://example.com/old", Instant.now().minusSeconds(60), owner));

        mockMvc.perform(get("/expired-1"))
                .andExpect(status().isGone());
    }

    @Test
    void deleteEnforcesOwnership() throws Exception {
        String ownerToken = signupAndLogin("Dave", "dave@example.com");
        String otherToken = signupAndLogin("Eve", "eve@example.com");

        MvcResult created = mockMvc.perform(post("/api/urls")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "originalUrl", "https://example.com/owned",
                                "customAlias", "dave-link"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        long id = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(delete("/api/urls/" + id)
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/urls/999999")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/urls/" + id)
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isNoContent());

        assertThat(urlRepository.findById(id)).isEmpty();
    }

    private String signupAndLogin(String name, String email) throws Exception {
        userRepository.save(new User(name, email, passwordEncoder.encode("password123")));

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "password123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .get("accessToken")
                .asText();
    }
}
