package com.studysphere.multiplayer.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GameStateMessage {
    private String roomId;
    private String status;
    private int currentQuestionIndex;
    private int totalQuestions;
    private List<PlayerScoreMessage> leaderboard;
    private int timeRemaining;
    private boolean canSubmit;
}
