package com.smartpitch.backend.service.impl;

import com.smartpitch.backend.dto.request.PitchRelationRequest;
import com.smartpitch.backend.dto.request.PitchRequest;
import com.smartpitch.backend.dto.request.PitchStatusUpdateRequest;
import com.smartpitch.backend.dto.response.PitchResponse;
import com.smartpitch.backend.dto.response.PitchSummaryResponse;
import com.smartpitch.backend.entity.Pitch;
import com.smartpitch.backend.entity.PitchRelation;
import com.smartpitch.backend.entity.enums.PitchStatus;
import com.smartpitch.backend.entity.enums.PitchType;
import com.smartpitch.backend.exception.BadRequestException;
import com.smartpitch.backend.exception.ResourceNotFoundException;
import com.smartpitch.backend.repository.PitchRelationRepository;
import com.smartpitch.backend.repository.PitchRepository;
import com.smartpitch.backend.service.PitchService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PitchServiceImpl implements PitchService {

    private final PitchRepository pitchRepository;
    private final PitchRelationRepository pitchRelationRepository;

    @Override
    @Transactional(readOnly = true)
    public List<PitchResponse> getAllPitches(PitchType pitchType, PitchStatus status) {
        List<Pitch> pitches;
        if (pitchType != null && status != null) {
            pitches = pitchRepository.findByPitchTypeAndStatus(pitchType, status);
        } else if (pitchType != null) {
            pitches = pitchRepository.findByPitchType(pitchType);
        } else if (status != null) {
            pitches = pitchRepository.findByStatus(status);
        } else {
            pitches = pitchRepository.findAll();
        }
        return pitches.stream().map(PitchResponse::fromEntity).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PitchResponse getPitchById(Long id) {
        Pitch pitch = findPitchOrThrow(id);
        return buildPitchResponseWithRelations(pitch);
    }

    @Override
    @Transactional
    public PitchResponse createPitch(PitchRequest request) {
        String normalizedName = request.getName().trim();
        if (pitchRepository.existsByNameIgnoreCase(normalizedName)) {
            throw new BadRequestException("Tên sân '" + normalizedName + "' đã tồn tại");
        }

        Pitch pitch = Pitch.builder()
                .name(normalizedName)
                .pitchType(request.getPitchType())
                .isComposite(Boolean.TRUE.equals(request.getIsComposite()))
                .status(PitchStatus.ACTIVE)
                .description(request.getDescription() != null ? request.getDescription().trim() : null)
                .build();

        Pitch saved = pitchRepository.save(pitch);
        return PitchResponse.fromEntity(saved);
    }

    @Override
    @Transactional
    public PitchResponse updatePitch(Long id, PitchRequest request) {
        Pitch pitch = findPitchOrThrow(id);
        String normalizedName = request.getName().trim();

        if (pitchRepository.existsByNameIgnoreCaseAndIdNot(normalizedName, id)) {
            throw new BadRequestException("Tên sân '" + normalizedName + "' đã được sử dụng bởi sân khác");
        }

        pitch.setName(normalizedName);
        pitch.setPitchType(request.getPitchType());
        if (request.getIsComposite() != null) {
            pitch.setIsComposite(request.getIsComposite());
        }
        pitch.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);

        Pitch updated = pitchRepository.save(pitch);
        return buildPitchResponseWithRelations(updated);
    }

    @Override
    @Transactional
    public PitchResponse updatePitchStatus(Long id, PitchStatusUpdateRequest request) {
        Pitch pitch = findPitchOrThrow(id);
        pitch.setStatus(request.getStatus());
        Pitch updated = pitchRepository.save(pitch);
        return PitchResponse.fromEntity(updated);
    }

    @Override
    @Transactional
    public PitchResponse addChildPitches(Long parentId, PitchRelationRequest request) {
        Pitch parentPitch = findPitchOrThrow(parentId);

        for (Long childId : request.getChildPitchIds()) {
            if (parentId.equals(childId)) {
                throw new BadRequestException("Không thể gắn sân làm sân con của chính nó");
            }

            Pitch childPitch = findPitchOrThrow(childId);

            if (pitchRelationRepository.existsByParentPitchIdAndChildPitchId(parentId, childId)) {
                throw new BadRequestException("Sân '" + childPitch.getName() + "' đã là sân con của '" + parentPitch.getName() + "'");
            }
            if (pitchRelationRepository.existsByParentPitchIdAndChildPitchId(childId, parentId)) {
                throw new BadRequestException("Xung đột quan hệ cha - con giữa '" + parentPitch.getName() + "' và '" + childPitch.getName() + "'");
            }

            PitchRelation relation = PitchRelation.builder()
                    .parentPitch(parentPitch)
                    .childPitch(childPitch)
                    .build();
            pitchRelationRepository.save(relation);
        }

        // Tự động đánh dấu sân cha là sân gộp
        if (!Boolean.TRUE.equals(parentPitch.getIsComposite())) {
            parentPitch.setIsComposite(true);
            pitchRepository.save(parentPitch);
        }

        return buildPitchResponseWithRelations(parentPitch);
    }

    @Override
    @Transactional
    public PitchResponse removeChildPitch(Long parentId, Long childId) {
        Pitch parentPitch = findPitchOrThrow(parentId);
        PitchRelation relation = pitchRelationRepository.findByParentPitchIdAndChildPitchId(parentId, childId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy liên kết giữa sân cha ID " + parentId + " và sân con ID " + childId));

        pitchRelationRepository.delete(relation);

        // Nếu sân cha không còn sân con nào thì tắt cờ sân gộp
        if (pitchRelationRepository.countByParentPitchId(parentId) == 0) {
            parentPitch.setIsComposite(false);
            pitchRepository.save(parentPitch);
        }

        return buildPitchResponseWithRelations(parentPitch);
    }

    private Pitch findPitchOrThrow(Long id) {
        return pitchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sân bóng với ID: " + id));
    }

    private PitchResponse buildPitchResponseWithRelations(Pitch pitch) {
        List<PitchSummaryResponse> parents = pitchRelationRepository.findByChildPitchId(pitch.getId())
                .stream()
                .map(rel -> PitchSummaryResponse.fromEntity(rel.getParentPitch()))
                .toList();

        List<PitchSummaryResponse> children = pitchRelationRepository.findByParentPitchId(pitch.getId())
                .stream()
                .map(rel -> PitchSummaryResponse.fromEntity(rel.getChildPitch()))
                .toList();

        return PitchResponse.fromEntityWithRelations(pitch, parents, children);
    }
}