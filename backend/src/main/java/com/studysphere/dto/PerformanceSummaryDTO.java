package com.studysphere.dto;

import com.studysphere.entity.Difficulty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PerformanceSummaryDTO {
    private Long totalQuizzesAttempted;
    private Double averageAccuracy;
    private Difficulty recommendedDifficulty;
    private List<SubjectPerformanceDTO> weakSubjects;
    private List<SubjectPerformanceDTO> strongSubjects;
    private Map<String, Long> performanceByDifficulty;
}
