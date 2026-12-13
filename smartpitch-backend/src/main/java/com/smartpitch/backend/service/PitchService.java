package com.smartpitch.backend.service;

import com.smartpitch.backend.dto.request.PitchRelationRequest;
import com.smartpitch.backend.dto.request.PitchRequest;
import com.smartpitch.backend.dto.request.PitchStatusUpdateRequest;
import com.smartpitch.backend.dto.response.PitchResponse;
import com.smartpitch.backend.entity.enums.PitchStatus;
import com.smartpitch.backend.entity.enums.PitchType;

import java.util.List;

public interface PitchService {
    List<PitchResponse> getAllPitches(PitchType pitchType, PitchStatus status);
    PitchResponse getPitchById(Long id);
    PitchResponse createPitch(PitchRequest request);
    PitchResponse updatePitch(Long id, PitchRequest request);
    PitchResponse updatePitchStatus(Long id, PitchStatusUpdateRequest request);
    PitchResponse addChildPitches(Long parentId, PitchRelationRequest request);
    PitchResponse removeChildPitch(Long parentId, Long childId);
}