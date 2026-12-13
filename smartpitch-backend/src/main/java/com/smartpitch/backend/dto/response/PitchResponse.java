package com.smartpitch.backend.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.smartpitch.backend.entity.Pitch;
import com.smartpitch.backend.entity.enums.PitchStatus;
import com.smartpitch.backend.entity.enums.PitchType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PitchResponse {
    private Long id;
    private String name;
    private PitchType pitchType;
    private Boolean isComposite;
    private PitchStatus status;
    private String description;
    private List<PitchSummaryResponse> parentPitches;
    private List<PitchSummaryResponse> childPitches;

    public static PitchResponse fromEntity(Pitch pitch) {
        return PitchResponse.builder()
                .id(pitch.getId())
                .name(pitch.getName())
                .pitchType(pitch.getPitchType())
                .isComposite(pitch.getIsComposite())
                .status(pitch.getStatus())
                .description(pitch.getDescription())
                .build();
    }

    public static PitchResponse fromEntityWithRelations(
            Pitch pitch,
            List<PitchSummaryResponse> parentPitches,
            List<PitchSummaryResponse> childPitches
    ) {
        return PitchResponse.builder()
                .id(pitch.getId())
                .name(pitch.getName())
                .pitchType(pitch.getPitchType())
                .isComposite(pitch.getIsComposite())
                .status(pitch.getStatus())
                .description(pitch.getDescription())
                .parentPitches(parentPitches)
                .childPitches(childPitches)
                .build();
    }
}