package com.smartpitch.backend.dto.response;

import com.smartpitch.backend.entity.enums.BookingStatus;
import com.smartpitch.backend.entity.enums.PitchStatus;
import com.smartpitch.backend.entity.enums.PitchType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PitchAvailabilityResponse {
    private Long pitchId;
    private String pitchName;
    private PitchType pitchType;
    private Boolean isComposite;
    private PitchStatus status;
    private List<BusySlot> busySlots;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BusySlot {
        private LocalTime startTime;
        private LocalTime endTime;
        private String reason; // "BOOKED" hoặc "BLOCKED_BY_RELATED_PITCH"
        private String sourcePitchName;
        private BookingStatus bookingStatus;
    }
}