package com.pranav.society_vehicle_manager.api;

import java.util.*;
import javax.crypto.SecretKey;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import com.pranav.society_vehicle_manager.controller.AuthController;
import com.pranav.society_vehicle_manager.entity.User;
import com.pranav.society_vehicle_manager.enums.*;
import com.pranav.society_vehicle_manager.repository.UserRepository;
import com.pranav.society_vehicle_manager.security.*;
import com.pranav.society_vehicle_manager.service.*;
import tools.jackson.databind.json.JsonMapper;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, LoginService.class, JwtService.class, DwaarPalUserDetailsService.class})
class LoginApiTest extends ApiTestSupport {
    @MockitoBean UserRepository users;
    @Autowired PasswordEncoder encoder;
    @Autowired SecretKey signingKey;
    static final String BODY = "{\"phone\":\"0000000000\",\"password\":\"fixture-password\"}";

    User fixture(Role role) {
        User user = new User(); user.setId(10L); user.setPhone("0000000000"); user.setRole(role);
        user.setStatus(AccountStatus.ACTIVE); user.setPassword(encoder.encode("fixture-password"));
        when(users.findByPhone("0000000000")).thenReturn(Optional.of(user));
        return user;
    }
    @ParameterizedTest @EnumSource(Role.class)
    void loginAuthenticatesEveryRoleAndIssuesSignedTokenWithCorrectClaims(Role role) throws Exception {
        fixture(role);
        String body = mvc.perform(post("/api/auth/login").contentType("application/json").content(BODY))
                .andExpect(status().isOk()).andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(900)).andReturn().getResponse().getContentAsString();
        String token = JsonMapper.builder().build().readTree(body).get("accessToken").asString();
        Jwt jwt = NimbusJwtDecoder.withSecretKey(signingKey).build().decode(token);
        assertThat(jwt.getSubject()).isEqualTo("10");
        assertThat(jwt.getClaimAsString("iss")).isEqualTo("dwaar-pal");
        // Password authentication also contributes Spring Security's FACTOR_PASSWORD authority.
        // Assert exactly one application role so another role cannot be granted accidentally.
        assertThat(jwt.getClaimAsStringList("authorities").stream()
                .filter(authority -> authority.startsWith("ROLE_")).toList())
                .containsExactly("ROLE_"+role.name());
        assertThat(jwt.getClaimAsStringList("authorities")).contains("FACTOR_PASSWORD");
        assertThat(jwt.getExpiresAt().getEpochSecond()-jwt.getIssuedAt().getEpochSecond()).isEqualTo(900);
    }
    @Test void loginRejectsWrongPasswordWithoutToken() throws Exception {
        fixture(Role.RESIDENT);
        mvc.perform(post("/api/auth/login").contentType("application/json").content(BODY.replace("fixture-password","wrong-password")))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.accessToken").doesNotExist());
    }
    @Test void loginRejectsUnknownAccountWithoutToken() throws Exception {
        mvc.perform(post("/api/auth/login").contentType("application/json").content(BODY))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.accessToken").doesNotExist());
    }
    @Test void loginRejectsInactiveAccountWithoutToken() throws Exception {
        fixture(Role.RESIDENT).setStatus(AccountStatus.INACTIVE);
        mvc.perform(post("/api/auth/login").contentType("application/json").content(BODY))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.accessToken").doesNotExist());
    }
    @ParameterizedTest @ValueSource(strings={"{}","{\"phone\":\"0000000000\"}","{\"phone\":\" \",\"password\":\"fixture-password\"}"})
    void loginRequiresNonblankCredentials(String body) throws Exception {
        mvc.perform(post("/api/auth/login").contentType("application/json").content(body)).andExpect(status().isBadRequest());
        verifyNoInteractions(users);
    }
}
