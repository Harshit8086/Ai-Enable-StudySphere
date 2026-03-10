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
public class TutorSessionDto {
    private Long id;
    private String userEmail;
    private String title;
    private String tutorName;
    private String status;
    private String duration;
    private String summary;
    private String concepts;
    private String transcript;
    private String quizJson;
    private String aiCallSessionId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
