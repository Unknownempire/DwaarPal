package com.pranav.society_vehicle_manager.api;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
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

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(GateController.class)
@Import({SecurityConfig.class, GateService.class, GateMapper.class})
class GateListingTest extends ApiTestSupport {
    @MockitoBean UserRepository users;
    @MockitoBean SocietyRepository societies;
    @MockitoBean MembershipRepository memberships;
    @MockitoBean GateRepository gates;

    private Society member(Role role) {
        authenticate(role.name());
        User user = new User(); user.setId(10L); user.setRole(role); user.setStatus(AccountStatus.ACTIVE);
        Society society = new Society(); society.setId(20L);
        when(users.findById(10L)).thenReturn(Optional.of(user));
        when(societies.findById(20L)).thenReturn(Optional.of(society));
        when(memberships.existsByUserAndSocietyAndStatus(user, society, MembershipStatus.ACTIVE)).thenReturn(true);
        return society;
    }

    @ParameterizedTest @EnumSource(Role.class)
    void activeMembersOfEveryRoleCanReadTheirSocietyGates(Role role) throws Exception {
        Society society = member(role);
        Gate gate = new Gate(); gate.setId(30L); gate.setName("Main gate"); gate.setSociety(society);
        when(gates.findBySociety(society)).thenReturn(List.of(gate));
        mvc.perform(get("/api/gates").param("societyId", "20").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(30)).andExpect(jsonPath("$[0].name").value("Main gate"))
                .andExpect(jsonPath("$[0].active").value(true));
        verify(gates).findBySociety(society);
    }

    @ParameterizedTest @EnumSource(Role.class)
    void listingIncludesBothStatusesForEveryRole(Role role) throws Exception {
        Society society = member(role);
        Gate active = new Gate(); active.setId(30L); active.setName("Main gate"); active.setSociety(society);
        Gate inactive = new Gate(); inactive.setId(31L); inactive.setName("Closed gate"); inactive.setSociety(society); inactive.setActive(false);
        when(gates.findBySociety(society)).thenReturn(List.of(active, inactive));
        mvc.perform(get("/api/gates").param("societyId", "20").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].active").value(true))
                .andExpect(jsonPath("$[1].active").value(false));
    }

    @Test void noGatesReturnsEmptyArray() throws Exception {
        Society society = member(Role.ADMIN);
        when(gates.findBySociety(society)).thenReturn(List.of());
        mvc.perform(get("/api/gates").param("societyId", "20").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
    }

    @Test void anonymousCallerIsUnauthorized() throws Exception {
        mvc.perform(get("/api/gates").param("societyId", "20")).andExpect(status().isUnauthorized());
        verifyNoInteractions(users, gates, memberships);
    }

    @Test void inactiveAccountIsForbidden() throws Exception {
        authenticate("ADMIN");
        User user = new User(); user.setStatus(AccountStatus.INACTIVE);
        when(users.findById(10L)).thenReturn(Optional.of(user));
        mvc.perform(get("/api/gates").param("societyId", "20").header("Authorization", "Bearer test-token"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(gates, memberships);
    }

    @Test void membershipInAnotherSocietyDoesNotGrantAccess() throws Exception {
        member(Role.ADMIN);
        Society other = new Society(); other.setId(99L);
        when(societies.findById(99L)).thenReturn(Optional.of(other));
        mvc.perform(get("/api/gates").param("societyId", "99").header("Authorization", "Bearer test-token"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(gates);
    }

    @Test void missingUserReturnsNotFound() throws Exception {
        authenticate("ADMIN");
        mvc.perform(get("/api/gates").param("societyId", "20").header("Authorization", "Bearer test-token"))
                .andExpect(status().isNotFound());
        verifyNoInteractions(gates);
    }

    @Test void missingSocietyReturnsNotFound() throws Exception {
        member(Role.ADMIN);
        mvc.perform(get("/api/gates").param("societyId", "99").header("Authorization", "Bearer test-token"))
                .andExpect(status().isNotFound());
        verifyNoInteractions(gates);
    }

    @Test void missingSocietyParameterIsBadRequest() throws Exception {
        authenticate("ADMIN");
        mvc.perform(get("/api/gates").header("Authorization", "Bearer test-token"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(users, gates);
    }

    @Test void nonNumericSocietyParameterIsBadRequest() throws Exception {
        authenticate("ADMIN");
        mvc.perform(get("/api/gates").param("societyId", "abc").header("Authorization", "Bearer test-token"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(users, gates);
    }
}
