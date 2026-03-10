package com.studysphere.multiplayer.controller;

import com.studysphere.multiplayer.dto.*;
import com.studysphere.multiplayer.model.*;
import com.studysphere.multiplayer.service.MultiplayerRoomManager;
import com.studysphere.entity.User;
import com.studysphere.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/multiplayer")
public class MultiplayerController {
    
    private static final Logger logger = LoggerFactory.getLogger(MultiplayerController.class);
    
    private final MultiplayerRoomManager roomManager;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;
    
    public MultiplayerController(
            MultiplayerRoomManager roomManager,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.roomManager = roomManager;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }
    
    /**
     * Create a new room
     */
    @PostMapping("/create-room")
    public ResponseEntity<RoomResponse> createRoom(
            @RequestBody CreateRoomRequest request,
            Authentication authentication) {
        
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        MultiplayerRoom room = roomManager.createRoom(
                user.getId(),
                user.getName(),
                request.getSubjectId(),
                request.getTopicIds(),
                request.getDifficulty() != null ? request.getDifficulty() : "MEDIUM",
                request.getNumberOfQuestions() > 0 ? request.getNumberOfQuestions() : 10
        );
        
        logger.info("Room created: {} by {}", room.getRoomId(), user.getName());
        
        return ResponseEntity.ok(mapToRoomResponse(room));
    }
    
    /**
     * Join a room
     */
    @PostMapping("/join-room")
    public ResponseEntity<RoomResponse> joinRoom(
            @RequestBody JoinRoomRequest request,
            Authentication authentication) {
        
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        MultiplayerRoom room = roomManager.joinRoom(
                request.getRoomId(),
                user.getId(),
                user.getName()
        );
        
        // Broadcast updated player list
        messagingTemplate.convertAndSend(
                "/topic/room/" + request.getRoomId(),
                mapToRoomResponse(room)
        );
        
        return ResponseEntity.ok(mapToRoomResponse(room));
    }
    
    /**
     * Leave a room
     */
    @PostMapping("/leave-room")
    public ResponseEntity<Void> leaveRoom(
            @RequestBody JoinRoomRequest request,
            Authentication authentication) {
        
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        roomManager.leaveRoom(request.getRoomId(), user.getId());
        
        // Broadcast updated player list
        MultiplayerRoom room = roomManager.getRoom(request.getRoomId());
        if (room != null) {
            messagingTemplate.convertAndSend(
                    "/topic/room/" + request.getRoomId(),
                    mapToRoomResponse(room)
            );
        }
        
        return ResponseEntity.ok().build();
    }
    
    /**
     * Get room details
     */
    @GetMapping("/room/{roomId}")
    public ResponseEntity<RoomResponse> getRoom(@PathVariable String roomId) {
        MultiplayerRoom room = roomManager.getRoom(roomId);
        
        if (room == null) {
            return ResponseEntity.notFound().build();
        }
        
        // Refresh room data to get latest scores
        room = roomManager.getRoom(roomId);
        
        return ResponseEntity.ok(mapToRoomResponse(room));
    }
    
    /**
     * Get current game state (for clients joining mid-game)
     */
    @GetMapping("/room/{roomId}/state")
    public ResponseEntity<GameStateResponse> getGameState(@PathVariable String roomId) {
        MultiplayerRoom room = roomManager.getRoom(roomId);
        
        if (room == null) {
            return ResponseEntity.notFound().build();
        }
        
        if (room.getStatus() != RoomStatus.STARTED) {
            return ResponseEntity.ok(GameStateResponse.builder()
                    .status(room.getStatus().name())
                    .build());
        }
        
        QuizQuestion currentQuestion = room.getCurrentQuestion();
        if (currentQuestion != null) {
            return ResponseEntity.ok(GameStateResponse.builder()
                    .status(room.getStatus().name())
                    .currentQuestionIndex(room.getCurrentQuestionIndex() + 1)
                    .totalQuestions(room.getNumberOfQuestions())
                    .questionText(currentQuestion.getQuestionText())
                    .options(currentQuestion.getOptions())
                    .marks(currentQuestion.getMarks())
                    .timeRemaining(room.isCanSubmitAnswer() ? 30 : 0)
                    .build());
        }
        
        return ResponseEntity.ok(GameStateResponse.builder()
                .status(room.getStatus().name())
                .currentQuestionIndex(room.getCurrentQuestionIndex() + 1)
                .totalQuestions(room.getNumberOfQuestions())
                .build());
    }
    
    /**
     * Get all waiting rooms
     */
    @GetMapping("/waiting-rooms")
    public ResponseEntity<List<RoomResponse>> getWaitingRooms() {
        List<RoomResponse> rooms = roomManager.getWaitingRooms().stream()
                .map(this::mapToRoomResponse)
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(rooms);
    }
    
    /**
     * Helper method to map room to response
     */
    private RoomResponse mapToRoomResponse(MultiplayerRoom room) {
        List<RoomResponse.PlayerDTO> players = room.getPlayers().stream()
                .map(p -> RoomResponse.PlayerDTO.builder()
                        .id(p.getId())
                        .name(p.getName())
                        .score(p.getScore())
                        .correctAnswers(p.getCorrectAnswers())
                        .build())
                .collect(Collectors.toList());
        
        return RoomResponse.builder()
                .roomId(room.getRoomId())
                .hostId(room.getHostId())
                .hostName(room.getHostName())
                .subjectName(room.getSubjectName())
                .difficulty(room.getDifficulty())
                .numberOfQuestions(room.getNumberOfQuestions())
                .maxPlayers(room.getMaxPlayers())
                .currentPlayers(room.getPlayers().size())
                .status(room.getStatus().name())
                .questionsReady(!room.getQuestions().isEmpty())
                .players(players)
                .build();
    }
}
