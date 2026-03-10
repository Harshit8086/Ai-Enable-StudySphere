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
public class AiCallSessionDto {
    private Long id;
    private String sessionId;
    private String userEmail;
    private String videoTitle;
    private String notes;
    private String quizJson;
    private LocalDateTime createdAt;
}
