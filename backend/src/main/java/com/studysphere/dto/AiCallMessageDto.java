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
public class AiCallMessageDto {
    private Long id;
    private String role;
    private String transcriptText;
    private String answerText;
    private String audioBase64;
    private String audioFormat;
    private LocalDateTime timestamp;
}
