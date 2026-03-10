package com.studysphere.multiplayer.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MultiplayerRoom {
    
    private String roomId;
    private Long hostId;
    private String hostName;
    private Long subjectId;
    private String subjectName;
    private List<Long> topicIds;
    private List<String> topicNames;
    private String difficulty;
    private int numberOfQuestions;
    
    @Builder.Default
    private int maxPlayers = 50;
    
    @Builder.Default
    private List<Player> players = new ArrayList<>();
    
    @Builder.Default
    private Map<Long, Integer> scores = new ConcurrentHashMap<>();
    
    @Builder.Default
    private List<QuizQuestion> questions = new ArrayList<>();
    
    private int currentQuestionIndex;
    
    @Builder.Default
    private RoomStatus status = RoomStatus.WAITING;
    
    private LocalDateTime startTime;
    private LocalDateTime createdAt;
    private LocalDateTime questionStartTime;
    
    @Builder.Default
    private int questionDurationSeconds = 30;
    
    private String currentQuestionAnswer;
    private boolean canSubmitAnswer;
    
    public void addPlayer(Player player) {
        if (players.size() < maxPlayers) {
            players.add(player);
            scores.put(player.getId(), 0);
        }
    }
    
    public void removePlayer(Long playerId) {
        players.removeIf(p -> p.getId().equals(playerId));
        scores.remove(playerId);
    }
    
    public Player getPlayer(Long playerId) {
        return players.stream()
                .filter(p -> p.getId().equals(playerId))
                .findFirst()
                .orElse(null);
    }
    
    public boolean isHost(Long userId) {
        return hostId.equals(userId);
    }
    
    public boolean isPlayerInRoom(Long playerId) {
        return players.stream().anyMatch(p -> p.getId().equals(playerId));
    }
    
    public QuizQuestion getCurrentQuestion() {
        if (currentQuestionIndex >= 0 && currentQuestionIndex < questions.size()) {
            return questions.get(currentQuestionIndex);
        }
        return null;
    }
    
    public boolean isLastQuestion() {
        return currentQuestionIndex >= questions.size() - 1;
    }
    
    public int getTotalQuestions() {
        return questions.size();
    }
}
