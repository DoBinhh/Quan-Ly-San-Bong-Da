package com.smartpitch.backend.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalTime;

@Data
public class BookingCreateRequest {

    @NotNull(message = "ID sân bóng không được để trống")
    private Long pitchId;

    @NotNull(message = "Ngày đặt sân không được để trống")
    @Schema(type = "string", example = "2026-12-20")
    private LocalDate bookingDate;

    @NotNull(message = "Giờ bắt đầu không được để trống")
    @Schema(type = "string", example = "17:00:00")
    private LocalTime startTime;

    @NotNull(message = "Giờ kết thúc không được để trống")
    @Schema(type = "string", example = "18:30:00")
    private LocalTime endTime;

    @Size(max = 100, message = "Tên khách hàng tối đa 100 ký tự")
    private String customerName;

    @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
    private String customerPhone;
}