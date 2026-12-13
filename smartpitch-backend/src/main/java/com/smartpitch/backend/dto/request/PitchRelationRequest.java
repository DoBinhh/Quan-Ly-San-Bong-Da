package com.smartpitch.backend.dto.request;

import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

@Data
public class PitchRelationRequest {

    @NotEmpty(message = "Danh sách ID sân con không được để trống")
    private List<Long> childPitchIds;
}