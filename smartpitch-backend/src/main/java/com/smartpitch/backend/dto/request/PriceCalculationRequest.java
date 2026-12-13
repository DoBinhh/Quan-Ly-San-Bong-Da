package com.smartpitch.backend.dto.request;

import com.smartpitch.backend.entity.enums.PitchType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
public class PriceCalculationRequest {

    @NotNull(message = "Loại sân không được để trống")
    private PitchType pitchType;

    @NotNull(message = "Ngày đặt sân không được để trống")
    @Schema(type = "string", example = "2026-12-20")
    private LocalDate bookingDate;

    @NotNull(message = "Giờ bắt đầu không được để trống")
    @Schema(type = "string", example = "16:30:00")
    private LocalTime startTime;

    @NotNull(message = "Giờ kết thúc không được để trống")
    @Schema(type = "string", example = "18:00:00")
    private LocalTime endTime;
}