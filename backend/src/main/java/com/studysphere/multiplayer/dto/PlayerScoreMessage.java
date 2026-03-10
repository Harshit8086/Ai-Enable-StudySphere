package com.studysphere.multiplayer.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerScoreMessage {
    private Long playerId;
    private String playerName;
    private int score;
    private int correctAnswers;
    private boolean answered;
}
