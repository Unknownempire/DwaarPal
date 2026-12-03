package com.pranav.society_vehicle_manager.api;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import com.pranav.society_vehicle_manager.controller.UserController;
import com.pranav.society_vehicle_manager.entity.User;
import com.pranav.society_vehicle_manager.enums.*;
import com.pranav.society_vehicle_manager.repository.UserRepository;
import com.pranav.society_vehicle_manager.security.SecurityConfig;
import com.pranav.society_vehicle_manager.service.UserService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(UserController.class)
@Import({SecurityConfig.class, UserService.class})
class RegistrationApiTest extends ApiTestSupport {
    @MockitoBean UserRepository users;
    @Autowired PasswordEncoder encoder;
    // Deliberately synthetic fixture credentials, unrelated to local test accounts.
    static final String BODY = "{\"name\":\" Test Resident \",\"phone\":\" 0000000000 \",\"email\":\"TEST@example.invalid\",\"password\":\"fixture-password\",\"role\":\"ADMIN\"}";

    @Test void registrationIsPublicCreatesActiveResidentAndNeverExposesPassword() throws Exception {
        when(users.save(any())).thenAnswer(call -> {
            User user = call.getArgument(0);
            assertThat(user.getRole()).isEqualTo(Role.RESIDENT);
            assertThat(user.getStatus()).isEqualTo(AccountStatus.ACTIVE);
            assertThat(user.getName()).isEqualTo("Test Resident");
            assertThat(encoder.matches("fixture-password",user.getPassword())).isTrue();
            user.setId(10L); return user;
        });
        mvc.perform(post("/api/users").contentType("application/json").content(BODY))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.role").value("RESIDENT"))
                .andExpect(jsonPath("$.phone").value("0000000000"))
                .andExpect(jsonPath("$.email").value("test@example.invalid"))
                .andExpect(jsonPath("$.password").doesNotExist());
    }
    @Test void registrationRejectsDuplicatePhone() throws Exception {
        when(users.existsByPhone("0000000000")).thenReturn(true);
        mvc.perform(post("/api/users").contentType("application/json").content(BODY)).andExpect(status().isConflict());
        verify(users,never()).save(any());
    }
    @Test void registrationRejectsDuplicateEmailIgnoringCase() throws Exception {
        when(users.existsByEmailIgnoreCase("test@example.invalid")).thenReturn(true);
        mvc.perform(post("/api/users").contentType("application/json").content(BODY)).andExpect(status().isConflict());
        verify(users,never()).save(any());
    }
    @ParameterizedTest @ValueSource(strings={"{}","{\"name\":\"Test\",\"phone\":\"0000000000\",\"password\":\"short\"}","{\"name\":\"Test\",\"phone\":\"0000000000\",\"password\":\"fixture-password\",\"email\":\"bad-email\"}"})
    void registrationRejectsInvalidInput(String body) throws Exception {
        mvc.perform(post("/api/users").contentType("application/json").content(body)).andExpect(status().isBadRequest());
        verifyNoInteractions(users);
    }
}
