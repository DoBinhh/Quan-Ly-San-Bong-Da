package com.smartpitch.backend.entity;

import com.smartpitch.backend.entity.enums.PitchStatus;
import com.smartpitch.backend.entity.enums.PitchType;
import com.smartpitch.backend.entity.enums.PitchTypeConverter;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "pitches")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Pitch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String name;

    @Convert(converter = PitchTypeConverter.class)
    @Column(name = "pitch_type", nullable = false, columnDefinition = "ENUM('5', '7', '9')")
    private PitchType pitchType;

    @Column(name = "is_composite", nullable = false)
    @Builder.Default
    private Boolean isComposite = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "ENUM('ACTIVE', 'MAINTENANCE')")
    @Builder.Default
    private PitchStatus status = PitchStatus.ACTIVE;

    @Column(length = 255)
    private String description;
}