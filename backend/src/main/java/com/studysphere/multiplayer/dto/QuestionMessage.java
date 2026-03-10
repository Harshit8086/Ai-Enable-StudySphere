package com.studysphere.multiplayer.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QuestionMessage {
    private String roomId;
    private int questionIndex;
    private int totalQuestions;
    private String questionText;
    private java.util.List<String> options;
    private int timeLimit;
    private int marks;
}
