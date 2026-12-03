package com.pranav.society_vehicle_manager.api;

import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import com.pranav.society_vehicle_manager.controller.EntryExitController;
import com.pranav.society_vehicle_manager.entity.*;
import com.pranav.society_vehicle_manager.enums.*;
import com.pranav.society_vehicle_manager.mapper.EntryExitMapper;
import com.pranav.society_vehicle_manager.repository.*;
import com.pranav.society_vehicle_manager.security.SecurityConfig;
import com.pranav.society_vehicle_manager.service.EntryExitService;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(EntryExitController.class)
@Import({SecurityConfig.class, EntryExitService.class, EntryExitMapper.class})
class HistoryApiTest extends ApiTestSupport {
    @MockitoBean UserRepository users;
    @MockitoBean MembershipRepository memberships;
    @MockitoBean VehicleRepository vehicles;
    @MockitoBean EntryExitRecordRepository records;
    User user; Society society; Membership membership; Vehicle vehicle;
    void fixture(Role role) {
        authenticate(role.name());
        user = new User(); user.setId(10L); user.setRole(role); user.setStatus(AccountStatus.ACTIVE);
        society = new Society(); society.setId(20L);
        membership = new Membership(); membership.setUser(user); membership.setSociety(society); membership.setStatus(MembershipStatus.ACTIVE);
        vehicle = new Vehicle(); vehicle.setMembership(membership); vehicle.setRegistrationNumber("MH12AB1234");
        when(users.findById(10L)).thenReturn(Optional.of(user));
        when(vehicles.findByRegistrationNumber("MH12AB1234")).thenReturn(Optional.of(vehicle));
    }
    @ParameterizedTest @ValueSource(strings={"ADMIN","GUARD"})
    void staffHistoryQueriesOnlyActiveAssignedSocietiesAndDeduplicates(String role) throws Exception {
        fixture(Role.valueOf(role));
        Society second = new Society(); second.setId(99L);
        Membership additional = new Membership(); additional.setSociety(second);
        when(memberships.findByUserAndStatus(user,MembershipStatus.ACTIVE)).thenReturn(List.of(membership,membership,additional));
        mvc.perform(get("/api/entry-exit/history").header("Authorization","Bearer test-token"))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
        verify(records,times(1)).findByVehicle_Membership_SocietyOrderByTimestampDesc(society);
        verify(records,times(1)).findByVehicle_Membership_SocietyOrderByTimestampDesc(second);
        verifyNoMoreInteractions(records);
    }
    @Test void staffHistoryWithoutAssignmentsIsEmpty() throws Exception {
        fixture(Role.GUARD);
        mvc.perform(get("/api/entry-exit/history").header("Authorization","Bearer test-token"))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
        verifyNoInteractions(records);
    }
    @Test void staffHistoryRejectsResident() throws Exception {
        authenticate("RESIDENT");
        mvc.perform(get("/api/entry-exit/history").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(records);
    }
    @ParameterizedTest @EnumSource(Role.class)
    void vehicleHistoryAllowsOwnerAndAssignedStaff(Role role) throws Exception {
        fixture(role);
        when(memberships.existsByUserAndSocietyAndStatus(user,society,MembershipStatus.ACTIVE)).thenReturn(true);
        Gate gate = new Gate(); gate.setName("Main gate");
        EntryExitRecord record = new EntryExitRecord(); record.setId(60L); record.setVehicle(vehicle); record.setGate(gate); record.setType(EntryExitType.ENTRY);
        when(records.findByVehicle_RegistrationNumberOrderByTimestampDesc("MH12AB1234")).thenReturn(List.of(record));
        mvc.perform(get("/api/entry-exit/vehicles/mh12ab1234/history").header("Authorization","Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(60))
                .andExpect(jsonPath("$[0].gateName").value("Main gate"));
    }
    @ParameterizedTest @EnumSource(Role.class)
    void vehicleHistoryDeniesOtherResidentsAndUnassignedStaff(Role role) throws Exception {
        fixture(role); User owner = new User(); owner.setId(99L); membership.setUser(owner);
        mvc.perform(get("/api/entry-exit/vehicles/MH12AB1234/history").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(records);
    }
    @Test void vehicleHistoryUnknownVehicleIsNotFound() throws Exception {
        fixture(Role.RESIDENT);
        mvc.perform(get("/api/entry-exit/vehicles/UNKNOWN/history").header("Authorization","Bearer test-token"))
                .andExpect(status().isNotFound());
    }
    @Test void vehicleHistoryRequiresAuthentication() throws Exception {
        mvc.perform(get("/api/entry-exit/vehicles/MH12AB1234/history")).andExpect(status().isUnauthorized());
    }
    @Test void vehicleHistoryRejectsInactiveAccount() throws Exception {
        fixture(Role.RESIDENT); user.setStatus(AccountStatus.INACTIVE);
        mvc.perform(get("/api/entry-exit/vehicles/MH12AB1234/history").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(records);
    }
    @Test void staffHistoryRejectsInactiveAccount() throws Exception {
        fixture(Role.ADMIN); user.setStatus(AccountStatus.INACTIVE);
        mvc.perform(get("/api/entry-exit/history").header("Authorization","Bearer test-token"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(records);
    }
}
