package com.studysphere.dto;

import com.studysphere.entity.Difficulty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Quiz3DReviewDataDTO {
    private Long quizId;
    private String quizTitle;
    private Integer totalQuestions;
    private Integer correctCount;
    private Integer wrongCount;
    private Double accuracyPercentage;
    private List<Question3DDataDTO> questions;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Question3DDataDTO {
        private Long questionId;
        private Boolean isCorrect;
        private Difficulty difficulty;
        private Double marks;
        private String topicName;
        private Integer positionIndex;
    }
}
