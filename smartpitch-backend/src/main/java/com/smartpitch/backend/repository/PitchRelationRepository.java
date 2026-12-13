package com.smartpitch.backend.repository;

import com.smartpitch.backend.entity.PitchRelation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PitchRelationRepository extends JpaRepository<PitchRelation, Long> {

    @Query("SELECT pr.parentPitch.id FROM PitchRelation pr WHERE pr.childPitch.id = :pitchId")
    List<Long> findParentIdsByChildId(@Param("pitchId") Long pitchId);

    @Query("SELECT pr.childPitch.id FROM PitchRelation pr WHERE pr.parentPitch.id = :pitchId")
    List<Long> findChildIdsByParentId(@Param("pitchId") Long pitchId);

    @Modifying
    @Query("DELETE FROM PitchRelation pr WHERE pr.parentPitch.id = :parentId")
    void deleteByParentPitchId(@Param("parentId") Long parentId);
    List<PitchRelation> findByParentPitchId(Long parentPitchId);
    List<PitchRelation> findByChildPitchId(Long childPitchId);
    boolean existsByParentPitchIdAndChildPitchId(Long parentPitchId, Long childPitchId);
    Optional<PitchRelation> findByParentPitchIdAndChildPitchId(Long parentPitchId, Long childPitchId);
    long countByParentPitchId(Long parentPitchId);
}