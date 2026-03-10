package com.studysphere.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuizAttemptRequestDTO {

    @NotNull(message = "Quiz ID is required")
    private Long quizId;

    @NotNull(message = "Answers are required")
    private Map<Long, String> answers;
}
