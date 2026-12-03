package com.pranav.society_vehicle_manager.api;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import com.pranav.society_vehicle_manager.controller.LocationCatalogController;
import com.pranav.society_vehicle_manager.entity.*;
import com.pranav.society_vehicle_manager.repository.*;
import com.pranav.society_vehicle_manager.security.SecurityConfig;
import com.pranav.society_vehicle_manager.service.LocationCatalogService;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(LocationCatalogController.class)
@Import({SecurityConfig.class, LocationCatalogService.class})
class CatalogApiTest extends ApiTestSupport {
    @MockitoBean SocietyRepository societies;
    @MockitoBean BuildingRepository buildings;
    @MockitoBean FlatRepository flats;

    @Test void societiesArePublicAndIncludeLocationFields() throws Exception {
        Society society = new Society(); society.setId(20L); society.setName("Test society"); society.setCity("Pune"); society.setState("Maharashtra");
        when(societies.findAll()).thenReturn(List.of(society));
        mvc.perform(get("/api/societies")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(20)).andExpect(jsonPath("$[0].name").value("Test society"))
                .andExpect(jsonPath("$[0].city").value("Pune")).andExpect(jsonPath("$[0].state").value("Maharashtra"));
    }
    @Test void buildingsArePublicAndScopedToRequestedSociety() throws Exception {
        Society society = new Society(); society.setId(20L);
        Building building = new Building(); building.setId(30L); building.setName("A wing"); building.setSociety(society);
        when(buildings.findBySociety_IdOrderByIdAsc(20L)).thenReturn(List.of(building));
        mvc.perform(get("/api/societies/20/buildings")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(30)).andExpect(jsonPath("$[0].societyId").value(20));
        verify(buildings).findBySociety_IdOrderByIdAsc(20L);
    }
    @Test void buildingsForUnknownSocietyReturnEmptyArray() throws Exception {
        mvc.perform(get("/api/societies/99/buildings")).andExpect(status().isOk()).andExpect(content().json("[]"));
    }
    @Test void buildingsRequireNumericSocietyId() throws Exception {
        mvc.perform(get("/api/societies/abc/buildings")).andExpect(status().isBadRequest());
        verifyNoInteractions(buildings);
    }
    @Test void flatsArePublicAndScopedToRequestedBuilding() throws Exception {
        Building building = new Building(); building.setId(30L);
        Flat flat = new Flat(); flat.setId(40L); flat.setFlatNumber("101"); flat.setBuilding(building);
        when(flats.findByBuilding_IdOrderByFlatNumberAsc(30L)).thenReturn(List.of(flat));
        mvc.perform(get("/api/buildings/30/flats")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(40)).andExpect(jsonPath("$[0].flatNumber").value("101"))
                .andExpect(jsonPath("$[0].buildingId").value(30));
        verify(flats).findByBuilding_IdOrderByFlatNumberAsc(30L);
    }
    @Test void flatsForUnknownBuildingReturnEmptyArray() throws Exception {
        mvc.perform(get("/api/buildings/99/flats")).andExpect(status().isOk()).andExpect(content().json("[]"));
    }
    @Test void flatsRequireNumericBuildingId() throws Exception {
        mvc.perform(get("/api/buildings/abc/flats")).andExpect(status().isBadRequest());
        verifyNoInteractions(flats);
    }
    @Test void societiesWithoutEntriesReturnEmptyArray() throws Exception {
        mvc.perform(get("/api/societies")).andExpect(status().isOk()).andExpect(content().json("[]"));
    }
}
