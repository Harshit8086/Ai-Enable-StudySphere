package com.studysphere.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubjectPerformanceDTO {
    private Long subjectId;
    private String subjectName;
    private Double averageAccuracy;
    private Long attemptCount;
}
