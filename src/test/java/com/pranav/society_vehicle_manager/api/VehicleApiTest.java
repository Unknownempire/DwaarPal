package com.pranav.society_vehicle_manager.api;

import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import com.pranav.society_vehicle_manager.controller.VehicleController;
import com.pranav.society_vehicle_manager.entity.*;
import com.pranav.society_vehicle_manager.enums.*;
import com.pranav.society_vehicle_manager.mapper.*;
import com.pranav.society_vehicle_manager.repository.*;
import com.pranav.society_vehicle_manager.security.SecurityConfig;
import com.pranav.society_vehicle_manager.service.VehicleService;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(VehicleController.class)
@Import({SecurityConfig.class, VehicleService.class, VehicleMapper.class, EntryExitMapper.class})
class VehicleApiTest extends ApiTestSupport {
    @MockitoBean UserRepository users;
    @MockitoBean SocietyRepository societies;
    @MockitoBean MembershipRepository memberships;
    @MockitoBean VehicleRepository vehicles;
    @MockitoBean GateRepository gates;
    @MockitoBean EntryExitRecordRepository records;
    User user; User owner; Society society; Membership membership; Vehicle vehicle; Gate gate;
    static final String BODY = "{\"registrationNumber\":\" mh12ab1234 \",\"type\":\"CAR\",\"company\":\"Test\",\"model\":\"Model\"}";

    void fixture(Role role) {
        authenticate(role.name());
        user = new User(); user.setId(10L); user.setName("Test user"); user.setRole(role); user.setStatus(AccountStatus.ACTIVE);
        owner = new User(); owner.setId(role == Role.RESIDENT ? 10L : 50L); owner.setName("Owner"); owner.setRole(Role.RESIDENT); owner.setStatus(AccountStatus.ACTIVE);
        society = new Society(); society.setId(20L); society.setName("Test society");
        membership = new Membership(); membership.setId(40L); membership.setUser(owner); membership.setSociety(society); membership.setStatus(MembershipStatus.ACTIVE);
        vehicle = new Vehicle(); vehicle.setRegistrationNumber("MH12AB1234"); vehicle.setMembership(membership);
        vehicle.setStatus(Status.PENDING); vehicle.setType(VehicleType.CAR); vehicle.setLocationStatus(VehicleLocationStatus.UNKNOWN);
        gate = new Gate(); gate.setId(30L); gate.setSociety(society); gate.setName("Main gate");
        when(users.findById(10L)).thenReturn(Optional.of(user));
        when(societies.findById(20L)).thenReturn(Optional.of(society));
        when(memberships.findById(40L)).thenReturn(Optional.of(membership));
        when(vehicles.findByRegistrationNumber("MH12AB1234")).thenReturn(Optional.of(vehicle));
        when(vehicles.save(any())).thenAnswer(call -> call.getArgument(0));
        when(gates.findById(30L)).thenReturn(Optional.of(gate));
    }
    @Test void registrationNormalizesPlateAndStartsPendingWithUnknownLocation() throws Exception {
        fixture(Role.RESIDENT);
        mvc.perform(post("/api/vehicles").param("membershipId","40").header("Authorization","Bearer test-token")
                .contentType("application/json").content(BODY)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.registrationNumber").value("MH12AB1234"))
                .andExpect(jsonPath("$.status").value("PENDING")).andExpect(jsonPath("$.membershipId").value(40));
        verify(vehicles).save(argThat(v -> v.getLocationStatus() == VehicleLocationStatus.UNKNOWN && v.getMembership() == membership));
    }
    @Test void registrationRejectsDuplicatePlate() throws Exception {
        fixture(Role.RESIDENT); when(vehicles.existsByRegistrationNumber("MH12AB1234")).thenReturn(true);
        mvc.perform(post("/api/vehicles").param("membershipId","40").header("Authorization","Bearer test-token")
                .contentType("application/json").content(BODY)).andExpect(status().isConflict());
        verify(vehicles,never()).save(any());
    }
    @Test void registrationRejectsSomeoneElsesMembership() throws Exception {
        fixture(Role.RESIDENT); owner.setId(99L);
        mvc.perform(post("/api/vehicles").param("membershipId","40").header("Authorization","Bearer test-token")
                .contentType("application/json").content(BODY)).andExpect(status().isForbidden());
        verify(vehicles,never()).save(any());
    }
    @ParameterizedTest @EnumSource(value=MembershipStatus.class,names={"PENDING","REJECTED","INACTIVE"})
    void registrationRequiresActiveMembership(MembershipStatus state) throws Exception {
        fixture(Role.RESIDENT); membership.setStatus(state);
        mvc.perform(post("/api/vehicles").param("membershipId","40").header("Authorization","Bearer test-token")
                .contentType("application/json").content(BODY)).andExpect(status().isForbidden());
        verify(vehicles,never()).save(any());
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN","GUARD"})
    void registrationRejectsStaff(String role) throws Exception {
        authenticate(role);
        mvc.perform(post("/api/vehicles").param("membershipId","40").header("Authorization","Bearer test-token")
                .contentType("application/json").content(BODY)).andExpect(status().isForbidden());
        verifyNoInteractions(vehicles);
    }
    @ParameterizedTest @EnumSource(Role.class)
    void lookupAllowsOwnerOrAssignedStaff(Role role) throws Exception {
        fixture(role);
        when(memberships.existsByUserAndSocietyAndStatus(user,society,MembershipStatus.ACTIVE)).thenReturn(true);
        mvc.perform(get("/api/vehicles/mh12ab1234").header("Authorization","Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.registrationNumber").value("MH12AB1234"));
    }
    @ParameterizedTest @EnumSource(Role.class)
    void lookupDeniesOtherResidentsAndUnassignedStaff(Role role) throws Exception {
        fixture(role); owner.setId(99L);
        mvc.perform(get("/api/vehicles/MH12AB1234").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
    }
    @Test void lookupDeniesInactiveOwnerMembership() throws Exception {
        fixture(Role.RESIDENT); membership.setStatus(MembershipStatus.INACTIVE);
        mvc.perform(get("/api/vehicles/MH12AB1234").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
    }
    @Test void lookupUnknownVehicleReturnsNotFound() throws Exception {
        fixture(Role.RESIDENT);
        mvc.perform(get("/api/vehicles/UNKNOWN").header("Authorization","Bearer test-token"))
                .andExpect(status().isNotFound());
    }
    @Test void lookupRequiresAuthentication() throws Exception {
        mvc.perform(get("/api/vehicles/MH12AB1234")).andExpect(status().isUnauthorized());
    }
    @Test void mineListsVehiclesForAuthenticatedResident() throws Exception {
        fixture(Role.RESIDENT); when(vehicles.findByMembership_User(user)).thenReturn(List.of(vehicle));
        mvc.perform(get("/api/vehicles/my-vehicles").header("Authorization","Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].membershipId").value(40));
        verify(vehicles).findByMembership_User(user);
    }
    @Test void mineReturnsEmptyForResidentWithoutVehicles() throws Exception {
        fixture(Role.RESIDENT);
        mvc.perform(get("/api/vehicles/my-vehicles").header("Authorization","Bearer test-token"))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN","GUARD"})
    void mineRejectsStaff(String role) throws Exception {
        authenticate(role);
        mvc.perform(get("/api/vehicles/my-vehicles").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(vehicles);
    }
    @Test void mineRejectsInactiveResident() throws Exception {
        fixture(Role.RESIDENT); user.setStatus(AccountStatus.INACTIVE);
        mvc.perform(get("/api/vehicles/my-vehicles").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
        verify(vehicles,never()).findByMembership_User(any());
    }
    @Test void pendingListsOnlySocietyPendingVehiclesWithActiveMembership() throws Exception {
        fixture(Role.ADMIN);
        when(memberships.existsByUserAndSocietyAndStatus(user,society,MembershipStatus.ACTIVE)).thenReturn(true);
        when(vehicles.findByMembership_SocietyAndStatusAndMembership_Status(society,Status.PENDING,MembershipStatus.ACTIVE)).thenReturn(List.of(vehicle));
        mvc.perform(get("/api/vehicles/pending").param("societyId","20").header("Authorization","Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].status").value("PENDING"));
        verify(vehicles).findByMembership_SocietyAndStatusAndMembership_Status(society,Status.PENDING,MembershipStatus.ACTIVE);
    }
    @Test void pendingRejectsUnassignedAdmin() throws Exception {
        fixture(Role.ADMIN);
        mvc.perform(get("/api/vehicles/pending").param("societyId","20").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
        verify(vehicles,never()).findByMembership_SocietyAndStatusAndMembership_Status(any(),any(),any());
    }
    @ParameterizedTest @ValueSource(strings={"RESIDENT","GUARD"})
    void pendingRejectsNonAdmins(String role) throws Exception {
        authenticate(role);
        mvc.perform(get("/api/vehicles/pending").param("societyId","20").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
    }
    @Test void pendingRequiresSociety() throws Exception {
        authenticate("ADMIN");
        mvc.perform(get("/api/vehicles/pending").header("Authorization","Bearer test-token"))
                .andExpect(status().isBadRequest());
    }
    void approvalFixture() {
        fixture(Role.ADMIN);
        when(memberships.existsByUserAndSocietyAndStatus(user,society,MembershipStatus.ACTIVE)).thenReturn(true);
    }
    @ParameterizedTest @ValueSource(strings={"APPROVED","REJECTED"})
    void approvalChangesPendingVehicleStatus(String decision) throws Exception {
        approvalFixture();
        mvc.perform(patch("/api/vehicles/mh12ab1234/status").param("societyId","20").param("updateStatus",decision)
                .header("Authorization","Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value(decision));
        verify(vehicles).save(vehicle);
    }
    @Test void approvalRejectsAnotherSocietysVehicle() throws Exception {
        approvalFixture(); Society other = new Society(); other.setId(99L); membership.setSociety(other);
        mvc.perform(patch("/api/vehicles/MH12AB1234/status").param("societyId","20").param("updateStatus","APPROVED")
                .header("Authorization","Bearer test-token")).andExpect(status().isForbidden());
        verify(vehicles,never()).save(any());
    }
    @Test void approvalRejectsUnassignedAdmin() throws Exception {
        fixture(Role.ADMIN);
        mvc.perform(patch("/api/vehicles/MH12AB1234/status").param("societyId","20").param("updateStatus","APPROVED")
                .header("Authorization","Bearer test-token")).andExpect(status().isForbidden());
        verify(vehicles,never()).save(any());
    }
    @Test void approvalRejectsInactiveOwnerMembership() throws Exception {
        approvalFixture(); membership.setStatus(MembershipStatus.INACTIVE);
        mvc.perform(patch("/api/vehicles/MH12AB1234/status").param("societyId","20").param("updateStatus","APPROVED")
                .header("Authorization","Bearer test-token")).andExpect(status().isForbidden());
        verify(vehicles,never()).save(any());
    }
    @Test void approvalRejectsRepeatedProcessing() throws Exception {
        approvalFixture(); vehicle.setStatus(Status.APPROVED);
        mvc.perform(patch("/api/vehicles/MH12AB1234/status").param("societyId","20").param("updateStatus","REJECTED")
                .header("Authorization","Bearer test-token")).andExpect(status().isConflict());
        verify(vehicles,never()).save(any());
    }
    @Test void approvalRejectsPendingAsDecision() throws Exception {
        approvalFixture();
        mvc.perform(patch("/api/vehicles/MH12AB1234/status").param("societyId","20").param("updateStatus","PENDING")
                .header("Authorization","Bearer test-token")).andExpect(status().isBadRequest());
        verify(vehicles,never()).save(any());
    }
    void movementFixture() {
        fixture(Role.GUARD); vehicle.setStatus(Status.APPROVED);
        when(memberships.findFirstByUserAndSocietyAndStatus(user,society,MembershipStatus.ACTIVE)).thenReturn(Optional.of(membership));
        when(records.save(any())).thenAnswer(call -> { EntryExitRecord record = call.getArgument(0); record.setId(60L); return record; });
    }
    @ParameterizedTest @ValueSource(strings={"ENTRY","EXIT"})
    void movementFromUnknownRecordsGuardGateTimeAndNewLocation(String type) throws Exception {
        movementFixture();
        mvc.perform(post("/api/vehicles/mh12ab1234/entry-exit").param("gateId","30").param("entryExitType",type)
                .header("Authorization","Bearer test-token")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value(type)).andExpect(jsonPath("$.timestamp").exists())
                .andExpect(jsonPath("$.currentLocation").value(type.equals("ENTRY") ? "INSIDE" : "OUTSIDE"));
        verify(records).save(argThat(r -> r.getGuard() == user && r.getGate() == gate && r.getVehicle() == vehicle));
    }
    @ParameterizedTest @ValueSource(strings={"ENTRY","EXIT"})
    void movementRejectsRepeatedEntryOrExit(String type) throws Exception {
        movementFixture(); vehicle.setLocationStatus(type.equals("ENTRY") ? VehicleLocationStatus.INSIDE : VehicleLocationStatus.OUTSIDE);
        mvc.perform(post("/api/vehicles/MH12AB1234/entry-exit").param("gateId","30").param("entryExitType",type)
                .header("Authorization","Bearer test-token")).andExpect(status().isBadRequest());
        verify(records,never()).save(any());
    }
    @Test void movementRejectsGateFromAnotherSociety() throws Exception {
        movementFixture(); Society other = new Society(); other.setId(99L); gate.setSociety(other);
        mvc.perform(post("/api/vehicles/MH12AB1234/entry-exit").param("gateId","30").param("entryExitType","ENTRY")
                .header("Authorization","Bearer test-token")).andExpect(status().isForbidden());
        assertThat(vehicle.getLocationStatus()).isEqualTo(VehicleLocationStatus.UNKNOWN);
        verify(records,never()).save(any());
    }
    @ParameterizedTest @EnumSource(value=Status.class,names={"PENDING","REJECTED"})
    void movementRejectsUnapprovedVehicle(Status state) throws Exception {
        movementFixture(); vehicle.setStatus(state);
        mvc.perform(post("/api/vehicles/MH12AB1234/entry-exit").param("gateId","30").param("entryExitType","ENTRY")
                .header("Authorization","Bearer test-token")).andExpect(status().isConflict());
        verify(records,never()).save(any());
    }
    @Test void movementRejectsUnassignedGuard() throws Exception {
        movementFixture(); when(memberships.findFirstByUserAndSocietyAndStatus(user,society,MembershipStatus.ACTIVE)).thenReturn(Optional.empty());
        mvc.perform(post("/api/vehicles/MH12AB1234/entry-exit").param("gateId","30").param("entryExitType","ENTRY")
                .header("Authorization","Bearer test-token")).andExpect(status().isForbidden());
        verify(records,never()).save(any());
    }
    @Test void movementRejectsInactiveOwnerMembership() throws Exception {
        movementFixture(); membership.setStatus(MembershipStatus.INACTIVE);
        mvc.perform(post("/api/vehicles/MH12AB1234/entry-exit").param("gateId","30").param("entryExitType","ENTRY")
                .header("Authorization","Bearer test-token")).andExpect(status().isConflict());
        verify(records,never()).save(any());
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN","RESIDENT"})
    void movementRejectsNonGuards(String role) throws Exception {
        authenticate(role);
        mvc.perform(post("/api/vehicles/MH12AB1234/entry-exit").param("gateId","30").param("entryExitType","ENTRY")
                .header("Authorization","Bearer test-token")).andExpect(status().isForbidden());
        verifyNoInteractions(records);
    }
    @ParameterizedTest @ValueSource(strings={"ENTRY","EXIT"})
    void movementRejectsInactiveGateWithoutChangingLocationOrSavingRecord(String type) throws Exception {
        movementFixture(); gate.setActive(false);
        mvc.perform(post("/api/vehicles/MH12AB1234/entry-exit").param("gateId","30").param("entryExitType",type)
                .header("Authorization","Bearer test-token")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Inactive gates cannot be used for entry or exit"));
        assertThat(vehicle.getLocationStatus()).isEqualTo(VehicleLocationStatus.UNKNOWN);
        verify(records,never()).save(any());
        verify(vehicles,never()).save(any());
    }

    @Test void movementRejectsUnknownGate() throws Exception {
        movementFixture();
        mvc.perform(post("/api/vehicles/MH12AB1234/entry-exit").param("gateId","99").param("entryExitType","ENTRY")
                .header("Authorization","Bearer test-token")).andExpect(status().isNotFound());
        verify(records,never()).save(any());
    }
    @Test void registrationRequiresBodyFields() throws Exception {
        authenticate("RESIDENT");
        mvc.perform(post("/api/vehicles").param("membershipId","40").header("Authorization","Bearer test-token")
                .contentType("application/json").content("{}")).andExpect(status().isBadRequest());
        verifyNoInteractions(vehicles);
    }
}
