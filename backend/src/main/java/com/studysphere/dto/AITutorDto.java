package com.studysphere.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AITutorDto {
    private Long id;
    private String userEmail;
    private String name;
    private String emoji;
    private String instructions;
    private LocalDateTime createdAt;
}
