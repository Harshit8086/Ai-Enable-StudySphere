package com.studysphere.multiplayer.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Player {
    private Long id;
    private String name;
    private String avatarUrl;
    private int score;
    private int correctAnswers;
    private boolean answered;
    private String selectedAnswer;
    private long joinedAt;
}
