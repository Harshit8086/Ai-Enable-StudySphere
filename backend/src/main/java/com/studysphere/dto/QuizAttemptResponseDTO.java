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
public class QuizAttemptResponseDTO {
    private Long attemptId;
    private Long quizId;
    private String quizTitle;
    private Double score;
    private Double accuracyPercentage;
    private PerformanceLevel performanceLevel;
    private Difficulty suggestedNextDifficulty;
    private LocalDateTime completedAt;
    private List<QuestionResultDTO> questionResults;
}
