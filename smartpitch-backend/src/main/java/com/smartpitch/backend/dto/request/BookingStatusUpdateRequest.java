package com.smartpitch.backend.dto.request;

import com.smartpitch.backend.entity.enums.BookingStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class BookingStatusUpdateRequest {

    @NotNull(message = "Trạng thái đơn đặt sân không được để trống")
    private BookingStatus status;
}