package com.studysphere.dto;

import com.studysphere.entity.Difficulty;
import com.studysphere.entity.QuestionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuestionReviewDTO {
    private Long questionId;
    private String questionText;
    private QuestionType type;
    private List<String> options;
    private String selectedAnswer;
    private String correctAnswer;
    private Boolean isCorrect;
    private Double marksObtained;
    private Double totalMarks;
    private Difficulty difficulty;
}
