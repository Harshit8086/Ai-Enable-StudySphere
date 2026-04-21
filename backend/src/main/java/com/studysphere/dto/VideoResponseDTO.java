package com.studysphere.dto;

import lombok.*;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VideoResponseDTO {
    private Long id;
    private String originalName;
    private String originalUrl;
    private String transcript;
    private String notes;
    private String videoPath;
    private String pdfUrl;
    private String noteId;
    private LocalDateTime createdAt;
}
