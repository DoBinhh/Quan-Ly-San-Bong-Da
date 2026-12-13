package com.smartpitch.backend.dto.request;

import com.smartpitch.backend.entity.enums.DayType;
import com.smartpitch.backend.entity.enums.PitchType;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalTime;

@Data
public class PricingRuleRequest {

    @NotNull(message = "Loại sân không được để trống")
    private PitchType pitchType;

    @NotNull(message = "Loại ngày (WEEKDAY/WEEKEND) không được để trống")
    private DayType dayType;

    @NotNull(message = "Giờ bắt đầu không được để trống")
    @Schema(type = "string", example = "17:00:00")
    private LocalTime startTime;

    @NotNull(message = "Giờ kết thúc không được để trống")
    @Schema(type = "string", example = "21:00:00")
    private LocalTime endTime;

    @NotNull(message = "Đơn giá mỗi giờ không được để trống")
    @DecimalMin(value = "1000", message = "Đơn giá phải lớn hơn hoặc bằng 1,000 VNĐ")
    private BigDecimal pricePerHour;
}