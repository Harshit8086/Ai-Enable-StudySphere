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
public class RoomResponse {
    private String roomId;
    private Long hostId;
    private String hostName;
    private String subjectName;
    private String difficulty;
    private int numberOfQuestions;
    private int maxPlayers;
    private int currentPlayers;
    private String status;
    private boolean questionsReady;
    private List<PlayerDTO> players;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PlayerDTO {
        private Long id;
        private String name;
        private int score;
        private int correctAnswers;
    }
}
