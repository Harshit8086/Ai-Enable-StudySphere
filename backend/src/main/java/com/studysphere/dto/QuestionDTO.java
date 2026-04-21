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
public class QuestionDTO {
    private Long id;
    private String questionText;
    private QuestionType type;
    private List<String> options;
    private String correctAnswer;
    private Difficulty difficulty;
    private Double marks;
}
