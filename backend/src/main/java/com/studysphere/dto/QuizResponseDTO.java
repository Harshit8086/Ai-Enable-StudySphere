package com.studysphere.dto;

import com.studysphere.entity.Difficulty;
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
public class QuizResponseDTO {
    private Long id;
    private String title;
    private Difficulty difficulty;
    private Double totalMarks;
    private Integer timeLimitMinutes;
    private Integer timeLimitSeconds;
    private Long subjectId;
    private String subjectName;
    private LocalDateTime createdAt;
    private List<QuestionDTO> questions;
}
