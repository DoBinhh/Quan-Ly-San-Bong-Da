package com.smartpitch.backend.dto.response;

import com.smartpitch.backend.entity.Pitch;
import com.smartpitch.backend.entity.enums.PitchStatus;
import com.smartpitch.backend.entity.enums.PitchType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PitchSummaryResponse {
    private Long id;
    private String name;
    private PitchType pitchType;
    private Boolean isComposite;
    private PitchStatus status;

    public static PitchSummaryResponse fromEntity(Pitch pitch) {
        return PitchSummaryResponse.builder()
                .id(pitch.getId())
                .name(pitch.getName())
                .pitchType(pitch.getPitchType())
                .isComposite(pitch.getIsComposite())
                .status(pitch.getStatus())
                .build();
    }
}