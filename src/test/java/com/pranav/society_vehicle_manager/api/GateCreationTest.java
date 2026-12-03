package com.pranav.society_vehicle_manager.api;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import com.pranav.society_vehicle_manager.controller.GateController;
import com.pranav.society_vehicle_manager.entity.*;
import com.pranav.society_vehicle_manager.enums.*;
import com.pranav.society_vehicle_manager.mapper.GateMapper;
import com.pranav.society_vehicle_manager.repository.*;
import com.pranav.society_vehicle_manager.security.SecurityConfig;
import com.pranav.society_vehicle_manager.service.GateService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(GateController.class)
@Import({SecurityConfig.class, GateService.class, GateMapper.class})
class GateCreationTest extends ApiTestSupport {
    @MockitoBean UserRepository users;
    @MockitoBean SocietyRepository societies;
    @MockitoBean MembershipRepository memberships;
    @MockitoBean GateRepository gates;

    private User admin(boolean assigned) {
        authenticate("ADMIN");
        User user = new User(); user.setId(10L); user.setRole(Role.ADMIN); user.setStatus(AccountStatus.ACTIVE);
        Society society = new Society(); society.setId(20L);
        when(users.findById(10L)).thenReturn(Optional.of(user));
        when(societies.findById(20L)).thenReturn(Optional.of(society));
        when(memberships.existsByUserAndSocietyAndStatus(user, society, MembershipStatus.ACTIVE)).thenReturn(assigned);
        return user;
    }

    @Test void assignedAdminCreatesTrimmedGateInRequestedSociety() throws Exception {
        admin(true);
        when(gates.save(any())).thenAnswer(call -> {
            Gate gate = call.getArgument(0);
            assertThat(gate.getName()).isEqualTo("Main gate");
            assertThat(gate.isActive()).isTrue();
            assertThat(gate.getSociety().getId()).isEqualTo(20L);
            gate.setId(30L); return gate;
        });
        mvc.perform(post("/api/societies/20/gates").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"name\":\" Main gate \"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(30))
                .andExpect(jsonPath("$.name").value("Main gate"))
                .andExpect(jsonPath("$.active").value(true));
    }

    @ParameterizedTest @ValueSource(strings = {"RESIDENT", "GUARD"})
    void nonAdminsCannotCreateGates(String role) throws Exception {
        authenticate(role);
        mvc.perform(post("/api/societies/20/gates").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"name\":\"Main gate\"}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(users, gates);
    }

    @Test void anonymousCallerCannotCreate() throws Exception {
        mvc.perform(post("/api/societies/20/gates").contentType("application/json").content("{\"name\":\"Main gate\"}"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(gates);
    }

    @ParameterizedTest @ValueSource(strings = {"{}", "{\"name\":null}", "{\"name\":\"\"}", "{\"name\":\"   \"}", "{"})
    void invalidBodyIsRejectedWithoutSaving(String body) throws Exception {
        authenticate("ADMIN");
        mvc.perform(post("/api/societies/20/gates").header("Authorization", "Bearer test-token")
                .contentType("application/json").content(body)).andExpect(status().isBadRequest());
        verifyNoInteractions(gates);
    }

    @Test void adminWithoutActiveMembershipCannotCreate() throws Exception {
        admin(false);
        mvc.perform(post("/api/societies/20/gates").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"name\":\"Main gate\"}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(gates);
    }

    @Test void inactiveAdminCannotCreate() throws Exception {
        admin(true).setStatus(AccountStatus.INACTIVE);
        mvc.perform(post("/api/societies/20/gates").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"name\":\"Main gate\"}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(gates);
    }

    @Test void nonexistentSocietyCannotReceiveGate() throws Exception {
        admin(true);
        mvc.perform(post("/api/societies/99/gates").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"name\":\"Main gate\"}"))
                .andExpect(status().isNotFound());
        verifyNoInteractions(gates);
    }
}
