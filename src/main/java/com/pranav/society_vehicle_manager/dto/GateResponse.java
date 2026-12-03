package com.pranav.society_vehicle_manager.dto;

import lombok.Getter;
import lombok.Setter;

@Getter 
@Setter
public class GateResponse {
    private Long id;
    private String name;
    private boolean active;
}
