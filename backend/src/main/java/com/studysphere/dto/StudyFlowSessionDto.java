package com.studysphere.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudyFlowSessionDto {
    private Long id;
    private String subject;
    private List<String> topics;
    private String youtubeUrl;
    private String videoUrl;
    private String transcript;
    private String notes;
    private Object quiz;
    private String pdfPath;
    private LocalDateTime createdAt;
    private String thumbnailUrl;
}
