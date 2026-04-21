package com.studysphere.multiplayer.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuizQuestion {
    private Long id;
    private String questionText;
    private List<String> options;
    private String correctAnswer;
    private int marks;
    private String difficulty;
    private String topicName;
    private String explanation;
}
