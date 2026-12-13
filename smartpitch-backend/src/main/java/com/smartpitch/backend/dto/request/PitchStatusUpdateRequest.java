package com.smartpitch.backend.dto.request;

import com.smartpitch.backend.entity.enums.PitchStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class PitchStatusUpdateRequest {

    @NotNull(message = "Trạng thái sân không được để trống")
    private PitchStatus status;
}