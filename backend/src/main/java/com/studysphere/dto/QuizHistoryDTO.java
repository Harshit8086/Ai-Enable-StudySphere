package com.studysphere.dto;

import com.studysphere.entity.Difficulty;
import com.studysphere.entity.PerformanceLevel;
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
public class QuizHistoryDTO {
    private Long attemptId;
    private Long quizId;
    private String title;
    private String subjectName;
    private Difficulty difficulty;
    private Double score;
    private Double totalMarks;
    private Double accuracyPercentage;
    private PerformanceLevel performanceLevel;
    private LocalDateTime completedAt;
    private Integer totalQuestions;
    private Integer correctAnswersCount;
    private Integer wrongAnswersCount;
}
