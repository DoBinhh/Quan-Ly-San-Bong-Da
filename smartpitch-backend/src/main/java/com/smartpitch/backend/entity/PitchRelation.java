package com.smartpitch.backend.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
        name = "pitch_relations",
        uniqueConstraints = @UniqueConstraint(name = "uq_pitch_relation", columnNames = {"parent_pitch_id", "child_pitch_id"})
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PitchRelation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "parent_pitch_id", nullable = false)
    private Pitch parentPitch;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "child_pitch_id", nullable = false)
    private Pitch childPitch;
}