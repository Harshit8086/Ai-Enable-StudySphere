package com.studysphere.multiplayer.controller;

import com.studysphere.multiplayer.dto.*;
import com.studysphere.multiplayer.model.*;
import com.studysphere.multiplayer.service.MultiplayerRoomManager;
import com.studysphere.entity.User;
import com.studysphere.repository.UserRepository;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;

@Controller
@MessageMapping("/room")
public class GameWebSocketController {
    
    private static final Logger logger = LoggerFactory.getLogger(GameWebSocketController.class);
    private static final int QUESTION_TIME_SECONDS = 30;
    private static final int MIN_TIME_BEFORE_AUTO_ADVANCE = 10;
    
    private final ConcurrentHashMap<String, Long> questionStartTimes = new ConcurrentHashMap<>();
    
    private final MultiplayerRoomManager roomManager;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;
    
    public GameWebSocketController(
            MultiplayerRoomManager roomManager,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.roomManager = roomManager;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }
    
    @MessageMapping("/{roomId}/start")
    public void startGame(@DestinationVariable String roomId, @Payload StartGameMessage message) {
        logger.info("Start game request for room: {}", roomId);
        
        MultiplayerRoom room = roomManager.getRoom(roomId);
        if (room == null) {
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/errors", 
                    "Room not found");
            return;
        }
        
        if (!room.isHost(message.getUserId())) {
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/errors", 
                    "Only host can start the game");
            return;
        }
        
        try {
            roomManager.startGame(roomId);
            
            messagingTemplate.convertAndSend("/topic/room/" + roomId, 
                    RoomMessage.builder()
                            .roomId(roomId)
                            .message("Game starting...")
                            .type("GAME_START")
                            .build());
            
            sendQuestion(roomId);
            
        } catch (Exception e) {
            logger.error("Error starting game: {}", e.getMessage());
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/errors", 
                    e.getMessage());
        }
    }
    
    @MessageMapping("/{roomId}/submit-answer")
    public void submitAnswer(@DestinationVariable String roomId, @Payload AnswerMessage message) {
        logger.info("Answer submitted by user {} in room {}", message.getUserId(), roomId);
        
        MultiplayerRoom room = roomManager.getRoom(roomId);
        if (room == null) {
            return;
        }
        
        Player player = room.getPlayer(message.getUserId());
        if (player == null) {
            return;
        }
        
        boolean success = roomManager.submitAnswer(roomId, message.getUserId(), message.getAnswer());
        
        if (success) {
            QuizQuestion currentQuestion = room.getCurrentQuestion();
            boolean isCorrect = currentQuestion != null && 
                    isCorrectAnswer(message.getAnswer(), currentQuestion.getCorrectAnswer());
            
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/player/" + message.getUserId(), 
                    AnswerResultMessage.builder()
                            .roomId(roomId)
                            .correct(isCorrect)
                            .correctAnswer(currentQuestion != null ? currentQuestion.getCorrectAnswer() : "")
                            .pointsEarned(isCorrect ? currentQuestion.getMarks() : 0)
                            .totalScore(player.getScore())
                            .build());
        }
    }
    
    @MessageMapping("/{roomId}/next-question")
    public void nextQuestion(@DestinationVariable String roomId, @Payload NextQuestionMessage message) {
        logger.info("Next question request for room: {}", roomId);
        
        MultiplayerRoom room = roomManager.getRoom(roomId);
        if (room == null) {
            return;
        }
        
        if (!room.isHost(message.getUserId())) {
            messagingTemplate.convertAndSend("/topic/room/" + roomId + "/errors", 
                    "Only host can move to next question");
            return;
        }
        
        boolean hasMore = roomManager.nextQuestion(roomId);
        
        if (hasMore) {
            sendQuestion(roomId);
        } else {
            finishGame(roomId);
        }
    }
    
    private void sendQuestion(String roomId) {
        MultiplayerRoom room = roomManager.getRoom(roomId);
        if (room == null) return;
        
        QuizQuestion question = room.getCurrentQuestion();
        if (question == null) {
            logger.error("No question found for room {} at index {}", roomId, room.getCurrentQuestionIndex());
            return;
        }
        
        logger.info("Sending question {} of {} for room {}", room.getCurrentQuestionIndex() + 1, room.getNumberOfQuestions(), roomId);
        
        QuestionMessage questionMessage = QuestionMessage.builder()
                .roomId(roomId)
                .questionIndex(room.getCurrentQuestionIndex() + 1)
                .totalQuestions(room.getNumberOfQuestions())
                .questionText(question.getQuestionText())
                .options(question.getOptions())
                .timeLimit(QUESTION_TIME_SECONDS)
                .marks(question.getMarks())
                .build();
        
        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/question", questionMessage);
        
        room.setCanSubmitAnswer(true);
        questionStartTimes.put(roomId, System.currentTimeMillis());
        
        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/timer", 
                TimerMessage.builder()
                        .roomId(roomId)
                        .timeRemaining(QUESTION_TIME_SECONDS)
                        .build());
        
        startTimer(roomId, QUESTION_TIME_SECONDS);
    }
    
    private void startTimer(String roomId, int seconds) {
        AtomicInteger timeLeft = new AtomicInteger(seconds);
        
        new Thread(() -> {
            while (timeLeft.get() > 0) {
                try {
                    Thread.sleep(1000);
                    int remaining = timeLeft.decrementAndGet();
                    
                    messagingTemplate.convertAndSend("/topic/room/" + roomId + "/timer", 
                            TimerMessage.builder()
                                    .roomId(roomId)
                                    .timeRemaining(remaining)
                                    .build());
                } catch (InterruptedException e) {
                    break;
                }
            }
            
            MultiplayerRoom room = roomManager.getRoom(roomId);
            if (room != null && room.getStatus() == RoomStatus.STARTED) {
                room.setCanSubmitAnswer(false);
                showResults(roomId);
            }
        }).start();
    }
    
    private void showResults(String roomId) {
        MultiplayerRoom room = roomManager.getRoom(roomId);
        if (room == null) return;
        
        logger.info("showResults called for room: {}, players: {}", roomId, room.getPlayers().size());
        for (Player p : room.getPlayers()) {
            logger.info("  {} - Score: {}, Correct: {}", p.getName(), p.getScore(), p.getCorrectAnswers());
        }
        
        List<PlayerScoreMessage> leaderboard = room.getPlayers().stream()
                .map(p -> PlayerScoreMessage.builder()
                        .playerId(p.getId())
                        .playerName(p.getName())
                        .score(p.getScore())
                        .correctAnswers(p.getCorrectAnswers())
                        .answered(p.isAnswered())
                        .build())
                .collect(Collectors.toList());
        
        logger.info("Sending results for room {}: {}", roomId, leaderboard);
        
        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/results", 
                GameStateMessage.builder()
                        .roomId(roomId)
                        .status("SHOW_RESULTS")
                        .currentQuestionIndex(room.getCurrentQuestionIndex() + 1)
                        .totalQuestions(room.getNumberOfQuestions())
                        .leaderboard(leaderboard)
                        .canSubmit(false)
                        .build());
    }
    
    private void finishGame(String roomId) {
        logger.info("finishGame called for room: {}", roomId);
        
        MultiplayerRoom room = roomManager.getRoom(roomId);
        if (room == null) {
            logger.error("Room not found: {}", roomId);
            return;
        }
        
        if (room.getStatus() == RoomStatus.FINISHED) {
            logger.warn("Game already finished for room: {}", roomId);
            return;
        }
        
        roomManager.finishGame(roomId);
        
        // Refresh player data from room after finishGame updates scores
        room = roomManager.getRoom(roomId);
        if (room == null) {
            logger.error("Room disappeared after finishGame: {}", roomId);
            return;
        }
        
        // Log player scores after finishGame
        logger.info("Player scores after finishGame:");
        for (Player p : room.getPlayers()) {
            logger.info("  {} - Score: {}, Correct: {}", p.getName(), p.getScore(), p.getCorrectAnswers());
        }
        
        List<PlayerScoreMessage> leaderboard = room.getPlayers().stream()
                .sorted((p1, p2) -> Integer.compare(p2.getScore(), p1.getScore()))
                .map(p -> PlayerScoreMessage.builder()
                        .playerId(p.getId())
                        .playerName(p.getName())
                        .score(p.getScore())
                        .correctAnswers(p.getCorrectAnswers())
                        .answered(p.isAnswered())
                        .build())
                .collect(Collectors.toList());
        
        logger.info("Sending game-over for room {} with leaderboard: {}", roomId, leaderboard);
        
        messagingTemplate.convertAndSend("/topic/room/" + roomId + "/game-over", 
                GameStateMessage.builder()
                        .roomId(roomId)
                        .status("FINISHED")
                        .currentQuestionIndex(room.getNumberOfQuestions())
                        .totalQuestions(room.getNumberOfQuestions())
                        .leaderboard(leaderboard)
                        .canSubmit(false)
                        .build());
    }
    
    private boolean isCorrectAnswer(String userAnswer, String correctAnswer) {
        if (userAnswer == null || correctAnswer == null) {
            return false;
        }
        
        String user = userAnswer.trim();
        String correct = correctAnswer.trim();
        
        String userLetter;
        if (user.matches("^[A-Da-d]\\).*")) {
            userLetter = user.substring(0, 1).toUpperCase();
        } else if (user.matches("^[A-Da-d]$")) {
            userLetter = user.toUpperCase();
        } else {
            userLetter = user;
        }
        
        String correctLetter;
        if (correct.matches("^[A-Da-d]\\).*")) {
            correctLetter = correct.substring(0, 1).toUpperCase();
        } else if (correct.matches("^[A-Da-d]$")) {
            correctLetter = correct.toUpperCase();
        } else {
            correctLetter = correct;
        }
        
        return userLetter.equalsIgnoreCase(correctLetter);
    }
}

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
class StartGameMessage {
    private Long userId;
    
    public Long getUserId() {
        return userId;
    }
}

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
class AnswerMessage {
    private Long userId;
    private String answer;
    
    public Long getUserId() {
        return userId;
    }
    
    public String getAnswer() {
        return answer;
    }
}

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
class NextQuestionMessage {
    private Long userId;
    
    public Long getUserId() {
        return userId;
    }
}
