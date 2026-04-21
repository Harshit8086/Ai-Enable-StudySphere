package com.studysphere.dto;

import com.studysphere.entity.Difficulty;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuizGenerationRequestDTO {

    @NotNull(message = "Subject ID is required")
    private Long subjectId;

    @NotNull(message = "Topic IDs are required")
    private List<Long> topicIds;

    @NotNull(message = "Difficulty is required")
    private Difficulty difficulty;

    @NotNull(message = "Number of questions is required")
    @Min(value = 1, message = "At least 1 question is required")
    private Integer numberOfQuestions;

    private Integer timeLimitMinutes;
}
