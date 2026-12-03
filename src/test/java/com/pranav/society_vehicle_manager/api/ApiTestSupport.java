package com.pranav.society_vehicle_manager.api;

import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.security.SecureRandom;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;

/** HTTP tests use synthetic decoded identities; no real accounts or tokens are needed. */
abstract class ApiTestSupport {
    @Autowired MockMvc mvc;
    @MockitoBean JwtDecoder decoder;

    @DynamicPropertySource
    static void testSigningKey(DynamicPropertyRegistry registry) {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        String key = Base64.getEncoder().encodeToString(bytes);
        registry.add("app.jwt.secret", () -> key);
    }

    void authenticate(String role) {
        when(decoder.decode("test-token")).thenReturn(Jwt.withTokenValue("test-token")
                .header("alg", "HS256").subject("10")
                .claim("authorities", List.of("ROLE_" + role))
                .issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(300)).build());
    }
}
