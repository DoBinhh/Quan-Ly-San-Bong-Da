package com.smartpitch.backend.dto.request;

import com.smartpitch.backend.entity.enums.PitchType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PitchRequest {

    @NotBlank(message = "Tên sân không được để trống")
    @Size(min = 2, max = 50, message = "Tên sân phải từ 2 đến 50 ký tự")
    private String name;

    @NotNull(message = "Loại sân không được để trống")
    private PitchType pitchType;

    private Boolean isComposite;

    @Size(max = 255, message = "Mô tả tối đa 255 ký tự")
    private String description;
}