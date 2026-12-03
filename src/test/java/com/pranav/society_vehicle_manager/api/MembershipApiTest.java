package com.pranav.society_vehicle_manager.api;

import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import com.pranav.society_vehicle_manager.controller.MembershipController;
import com.pranav.society_vehicle_manager.entity.*;
import com.pranav.society_vehicle_manager.enums.*;
import com.pranav.society_vehicle_manager.mapper.MembershipMapper;
import com.pranav.society_vehicle_manager.repository.*;
import com.pranav.society_vehicle_manager.security.SecurityConfig;
import com.pranav.society_vehicle_manager.service.MembershipService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(MembershipController.class)
@Import({SecurityConfig.class, MembershipService.class, MembershipMapper.class})
class MembershipApiTest extends ApiTestSupport {
    @MockitoBean UserRepository users;
    @MockitoBean SocietyRepository societies;
    @MockitoBean MembershipRepository memberships;
    @MockitoBean FlatRepository flats;
    User user; Society society; Flat flat; Membership membership;

    void fixture(Role role) {
        authenticate(role.name());
        user = new User(); user.setId(10L); user.setName("Test user"); user.setRole(role); user.setStatus(AccountStatus.ACTIVE);
        society = new Society(); society.setId(20L); society.setName("Test society");
        Building building = new Building(); building.setSociety(society);
        flat = new Flat(); flat.setId(30L); flat.setFlatNumber("101"); flat.setBuilding(building);
        membership = new Membership(); membership.setId(40L); membership.setUser(user);
        membership.setSociety(society); membership.setFlat(flat); membership.setStatus(MembershipStatus.ACTIVE);
        when(users.findById(10L)).thenReturn(Optional.of(user));
        when(societies.findById(20L)).thenReturn(Optional.of(society));
        when(flats.findById(30L)).thenReturn(Optional.of(flat));
        when(memberships.findById(40L)).thenReturn(Optional.of(membership));
        when(memberships.save(any())).thenAnswer(call -> call.getArgument(0));
    }

    @Test void applyCreatesPendingRequestWithTimestampAndCorrectOwner() throws Exception {
        fixture(Role.RESIDENT);
        mvc.perform(post("/api/memberships").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"societyId\":20,\"flatId\":30}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.userId").value(10)).andExpect(jsonPath("$.flatId").value(30))
                .andExpect(jsonPath("$.appliedAt").exists());
    }
    @ParameterizedTest @EnumSource(value=MembershipStatus.class, names={"ACTIVE","PENDING"})
    void applyRejectsDuplicateActiveOrPendingMembership(MembershipStatus status) throws Exception {
        fixture(Role.RESIDENT);
        when(memberships.existsByUserAndSocietyAndStatus(user, society, status)).thenReturn(true);
        mvc.perform(post("/api/memberships").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"societyId\":20,\"flatId\":30}"))
                .andExpect(status().isConflict());
        verify(memberships, never()).save(any());
    }
    @Test void applyRejectsFlatFromDifferentSociety() throws Exception {
        fixture(Role.RESIDENT); Society other = new Society(); other.setId(99L); flat.getBuilding().setSociety(other);
        mvc.perform(post("/api/memberships").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"societyId\":20,\"flatId\":30}"))
                .andExpect(status().isConflict());
        verify(memberships, never()).save(any());
    }
    @ParameterizedTest @ValueSource(strings={"{}","{\"societyId\":20}","{\"flatId\":30}"})
    void applyRequiresSocietyAndFlat(String body) throws Exception {
        authenticate("RESIDENT");
        mvc.perform(post("/api/memberships").header("Authorization", "Bearer test-token")
                .contentType("application/json").content(body)).andExpect(status().isBadRequest());
        verifyNoInteractions(memberships);
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN","GUARD"})
    void applyRejectsStaff(String role) throws Exception {
        authenticate(role);
        mvc.perform(post("/api/memberships").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"societyId\":20,\"flatId\":30}"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(memberships);
    }
    @ParameterizedTest @EnumSource(Role.class)
    void mineUsesAuthenticatedUserAndRoleSpecificScope(Role role) throws Exception {
        fixture(role);
        if (role == Role.RESIDENT) when(memberships.findByUserOrderByAppliedAtDesc(user)).thenReturn(List.of(membership));
        else when(memberships.findByUserAndStatus(user, MembershipStatus.ACTIVE)).thenReturn(List.of(membership));
        mvc.perform(get("/api/memberships/mine").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].userId").value(10));
        if (role == Role.RESIDENT) verify(memberships).findByUserOrderByAppliedAtDesc(user);
        else verify(memberships).findByUserAndStatus(user, MembershipStatus.ACTIVE);
    }
    @Test void mineReturnsEmptyArrayForNewResident() throws Exception {
        fixture(Role.RESIDENT);
        mvc.perform(get("/api/memberships/mine").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
    }
    @Test void mineDeniesInactiveAccount() throws Exception {
        fixture(Role.ADMIN); user.setStatus(AccountStatus.INACTIVE);
        mvc.perform(get("/api/memberships/mine").header("Authorization", "Bearer test-token"))
                .andExpect(status().isForbidden());
    }
    @Test void mineRequiresAuthentication() throws Exception {
        mvc.perform(get("/api/memberships/mine")).andExpect(status().isUnauthorized());
        verifyNoInteractions(memberships);
    }
    @Test void pendingListsOnlyRequestedSocietyPendingMemberships() throws Exception {
        fixture(Role.ADMIN);
        when(memberships.findFirstByUserAndSocietyAndStatus(user, society, MembershipStatus.ACTIVE)).thenReturn(Optional.of(membership));
        membership.setStatus(MembershipStatus.PENDING);
        when(memberships.findBySocietyAndStatusOrderByAppliedAtAsc(society, MembershipStatus.PENDING)).thenReturn(List.of(membership));
        mvc.perform(get("/api/memberships/pending").param("societyId","20").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].societyId").value(20))
                .andExpect(jsonPath("$[0].status").value("PENDING"));
        verify(memberships).findBySocietyAndStatusOrderByAppliedAtAsc(society, MembershipStatus.PENDING);
    }
    @Test void pendingDeniesAdminWithoutAssignment() throws Exception {
        fixture(Role.ADMIN);
        mvc.perform(get("/api/memberships/pending").param("societyId","20").header("Authorization", "Bearer test-token"))
                .andExpect(status().isForbidden());
        verify(memberships, never()).findBySocietyAndStatusOrderByAppliedAtAsc(any(),any());
    }
    @ParameterizedTest @ValueSource(strings={"RESIDENT","GUARD"})
    void pendingDeniesOtherRoles(String role) throws Exception {
        authenticate(role);
        mvc.perform(get("/api/memberships/pending").param("societyId","20").header("Authorization", "Bearer test-token"))
                .andExpect(status().isForbidden());
    }
    @Test void pendingRequiresSocietyParameter() throws Exception {
        authenticate("ADMIN");
        mvc.perform(get("/api/memberships/pending").header("Authorization", "Bearer test-token"))
                .andExpect(status().isBadRequest());
    }
    void decisionFixture() {
        fixture(Role.ADMIN);
        when(memberships.findFirstByUserAndSocietyAndStatus(user, society, MembershipStatus.ACTIVE)).thenReturn(Optional.of(membership));
        User resident = new User(); resident.setId(50L); resident.setRole(Role.RESIDENT); resident.setStatus(AccountStatus.ACTIVE);
        membership.setUser(resident); membership.setStatus(MembershipStatus.PENDING);
    }
    @ParameterizedTest @ValueSource(strings={"ACTIVE","REJECTED"})
    void decisionRecordsStatusReviewerAndTimestamp(String decision) throws Exception {
        decisionFixture();
        mvc.perform(patch("/api/memberships/40/decision").param("decision",decision).header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value(decision))
                .andExpect(jsonPath("$.reviewerUserId").value(10)).andExpect(jsonPath("$.reviewedAt").exists());
        verify(memberships).save(membership);
    }
    @ParameterizedTest @ValueSource(strings={"PENDING","INACTIVE","INVALID"})
    void decisionRejectsInvalidTransitions(String decision) throws Exception {
        authenticate("ADMIN");
        mvc.perform(patch("/api/memberships/40/decision").param("decision",decision).header("Authorization", "Bearer test-token"))
                .andExpect(status().isBadRequest());
        verify(memberships, never()).save(any());
    }
    @Test void decisionRejectsAlreadyProcessedMembership() throws Exception {
        decisionFixture(); membership.setStatus(MembershipStatus.ACTIVE);
        mvc.perform(patch("/api/memberships/40/decision").param("decision","ACTIVE").header("Authorization", "Bearer test-token"))
                .andExpect(status().isConflict());
        verify(memberships, never()).save(any());
    }
    @Test void decisionRejectsUnassignedAdmin() throws Exception {
        fixture(Role.ADMIN); membership.setStatus(MembershipStatus.PENDING);
        mvc.perform(patch("/api/memberships/40/decision").param("decision","ACTIVE").header("Authorization", "Bearer test-token"))
                .andExpect(status().isForbidden());
        verify(memberships, never()).save(any());
    }
    @Test void decisionCannotApproveInactiveResident() throws Exception {
        decisionFixture(); membership.getUser().setStatus(AccountStatus.INACTIVE);
        mvc.perform(patch("/api/memberships/40/decision").param("decision","ACTIVE").header("Authorization", "Bearer test-token"))
                .andExpect(status().isForbidden());
        verify(memberships, never()).save(any());
    }
    @Test void decisionCannotApproveDuplicateMembership() throws Exception {
        decisionFixture();
        when(memberships.existsByUserAndSocietyAndStatus(membership.getUser(), society, MembershipStatus.ACTIVE)).thenReturn(true);
        mvc.perform(patch("/api/memberships/40/decision").param("decision","ACTIVE").header("Authorization", "Bearer test-token"))
                .andExpect(status().isConflict());
        verify(memberships, never()).save(any());
    }
    @Test void leaveEndsOwnedActiveMembership() throws Exception {
        fixture(Role.RESIDENT);
        mvc.perform(patch("/api/memberships/40/leave").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("INACTIVE"))
                .andExpect(jsonPath("$.endedAt").exists());
        verify(memberships).save(membership);
    }
    @ParameterizedTest @EnumSource(value=MembershipStatus.class, names={"PENDING","REJECTED","INACTIVE"})
    void leaveRejectsNonActiveMembership(MembershipStatus status) throws Exception {
        fixture(Role.RESIDENT); membership.setStatus(status);
        mvc.perform(patch("/api/memberships/40/leave").header("Authorization", "Bearer test-token"))
                .andExpect(status().isConflict());
        verify(memberships, never()).save(any());
    }
    @Test void leaveRejectsAnotherResidentsMembership() throws Exception {
        fixture(Role.RESIDENT); User other = new User(); other.setId(99L); membership.setUser(other);
        mvc.perform(patch("/api/memberships/40/leave").header("Authorization", "Bearer test-token"))
                .andExpect(status().isForbidden());
        verify(memberships, never()).save(any());
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN","GUARD"})
    void leaveRejectsStaff(String role) throws Exception {
        authenticate(role);
        mvc.perform(patch("/api/memberships/40/leave").header("Authorization", "Bearer test-token"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(memberships);
    }
    @Test void leaveUnknownMembershipReturnsNotFound() throws Exception {
        authenticate("RESIDENT");
        mvc.perform(patch("/api/memberships/99/leave").header("Authorization", "Bearer test-token"))
                .andExpect(status().isNotFound());
    }
    @Test void applyRejectsInactiveResident() throws Exception {
        fixture(Role.RESIDENT); user.setStatus(AccountStatus.INACTIVE);
        mvc.perform(post("/api/memberships").header("Authorization", "Bearer test-token")
                .contentType("application/json").content("{\"societyId\":20,\"flatId\":30}"))
                .andExpect(status().isForbidden());
        verify(memberships, never()).save(any());
    }
}
