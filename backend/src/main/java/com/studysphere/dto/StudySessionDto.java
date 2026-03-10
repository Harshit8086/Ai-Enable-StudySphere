package com.studysphere.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudySessionDto {
    private Long id;
    private Integer durationMinutes;
    private LocalDateTime sessionDate;
    private Long subjectId;
    private String subjectName;
}
