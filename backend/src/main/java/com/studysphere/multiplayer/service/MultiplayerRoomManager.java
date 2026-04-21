package com.studysphere.multiplayer.service;

import com.studysphere.multiplayer.model.*;
import com.studysphere.entity.*;
import com.studysphere.dto.QuestionDTO;
import com.studysphere.repository.*;
import com.studysphere.service.AiQuizService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
public class MultiplayerRoomManager {
    
    private static final Logger logger = LoggerFactory.getLogger(MultiplayerRoomManager.class);
    private static final double REPEAT_QUESTION_PERCENTAGE = 0.2;
    
    private final ConcurrentHashMap<String, MultiplayerRoom> rooms = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<Long, String> userRoomMap = new ConcurrentHashMap<>();
    
    private final ConcurrentHashMap<String, List<QuizQuestion>> usedQuestionsMap = new ConcurrentHashMap<>();
    
    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final UserRepository userRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final AiQuizService aiQuizService;
    private final ScheduledExecutorService scheduler;
    
    private final ConcurrentHashMap<String, ScheduledFuture<?>> roomSchedules = new ConcurrentHashMap<>();
    
    public MultiplayerRoomManager(
            SubjectRepository subjectRepository,
            TopicRepository topicRepository,
            UserRepository userRepository,
            QuizAttemptRepository quizAttemptRepository,
            AiQuizService aiQuizService) {
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.userRepository = userRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.aiQuizService = aiQuizService;
        this.scheduler = java.util.concurrent.Executors.newScheduledThreadPool(4);
    }
    
    public synchronized MultiplayerRoom createRoom(Long hostId, String hostName, Long subjectId, 
                                                   List<Long> topicIds, String difficulty, int numberOfQuestions) {
        String roomId = generateRoomId();
        
        Subject subject = subjectRepository.findById(subjectId).orElse(null);
        String subjectName = subject != null ? subject.getName() : "General";
        
        List<String> topicNames = new ArrayList<>();
        if (topicIds != null && !topicIds.isEmpty()) {
            topicNames = topicRepository.findAllById(topicIds).stream()
                    .map(Topic::getTitle)
                    .collect(Collectors.toList());
        }
        
        MultiplayerRoom room = MultiplayerRoom.builder()
                .roomId(roomId)
                .hostId(hostId)
                .hostName(hostName)
                .subjectId(subjectId)
                .subjectName(subjectName)
                .topicIds(topicIds)
                .topicNames(topicNames)
                .difficulty(difficulty)
                .numberOfQuestions(numberOfQuestions)
                .maxPlayers(50)
                .players(new ArrayList<>())
                .scores(new ConcurrentHashMap<>())
                .questions(new ArrayList<>())
                .currentQuestionIndex(0)
                .status(RoomStatus.WAITING)
                .createdAt(LocalDateTime.now())
                .build();
        
        logger.info("Creating room {} with {} questions requested", roomId, numberOfQuestions);
        
        Player host = Player.builder()
                .id(hostId)
                .name(hostName)
                .score(0)
                .correctAnswers(0)
                .answered(false)
                .joinedAt(System.currentTimeMillis())
                .build();
        
        room.addPlayer(host);
        userRoomMap.put(hostId, roomId);
        
        rooms.put(roomId, room);
        logger.info("Room created: {} by host: {}", roomId, hostName);
        
        generateQuestionsAsync(room);
        
        return room;
    }
    
    private String getQuestionCacheKey(String subjectName, String difficulty) {
        return subjectName + "_" + difficulty;
    }
    
    private void generateQuestionsAsync(MultiplayerRoom room) {
        scheduler.submit(() -> {
            try {
                logger.info("Generating questions for room: {}", room.getRoomId());
                
                String cacheKey = getQuestionCacheKey(room.getSubjectName(), room.getDifficulty());
                List<QuizQuestion> previousQuestions = usedQuestionsMap.getOrDefault(cacheKey, new ArrayList<>());
                
                int totalQuestions = room.getNumberOfQuestions();
                
                List<QuizQuestion> finalQuestions = new ArrayList<>();
                
                int requestedCount = totalQuestions;
                int attempts = 0;
                int maxAttempts = 3;
                
                while (finalQuestions.size() < totalQuestions && attempts < maxAttempts) {
                    int needed = totalQuestions - finalQuestions.size();
                    logger.info("Generating {} questions for room {} (attempt {}, need {} more)", 
                        needed, room.getRoomId(), attempts + 1, needed);
                    
                    List<QuestionDTO> aiQuestions = aiQuizService.generateQuestions(
                            room.getSubjectName(),
                            room.getTopicNames(),
                            room.getDifficulty(),
                            needed,
                            Collections.emptyList()
                    );
                    
                    for (QuestionDTO q : aiQuestions) {
                        if (finalQuestions.size() >= totalQuestions) break;
                        finalQuestions.add(QuizQuestion.builder()
                            .id(q.getId() != null ? q.getId() : System.nanoTime())
                            .questionText(q.getQuestionText())
                            .options(q.getOptions() != null ? q.getOptions() : Arrays.asList("A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"))
                            .correctAnswer(q.getCorrectAnswer())
                            .marks(q.getMarks() != null ? q.getMarks().intValue() : 1)
                            .difficulty(q.getDifficulty() != null ? q.getDifficulty().name() : "MEDIUM")
                            .build());
                    }
                    
                    if (aiQuestions.isEmpty() || finalQuestions.size() < needed) {
                        logger.warn("AI returned fewer questions than requested: {} < {}", aiQuestions.size(), needed);
                    }
                    
                    attempts++;
                }
                
                logger.info("Final question count for room {}: {} (expected: {})", 
                    room.getRoomId(), finalQuestions.size(), totalQuestions);
                
                Collections.shuffle(finalQuestions);
                
                logger.info("Total questions generated for room {}: {} (expected: {})", 
                    room.getRoomId(), finalQuestions.size(), totalQuestions);
                
                synchronized (room) {
                    room.setQuestions(finalQuestions);
                    
                    List<QuizQuestion> updatedPrevious = new ArrayList<>(previousQuestions);
                    for (QuizQuestion q : finalQuestions) {
                        boolean exists = updatedPrevious.stream()
                                .anyMatch(pq -> pq.getQuestionText().equals(q.getQuestionText()));
                        if (!exists) {
                            updatedPrevious.add(q);
                        }
                    }
                    
                    if (updatedPrevious.size() > 100) {
                        updatedPrevious = updatedPrevious.subList(updatedPrevious.size() - 100, updatedPrevious.size());
                    }
                    usedQuestionsMap.put(cacheKey, updatedPrevious);
                    
                    logger.info("Questions generated for room: {} - {} questions (expected: {})", 
                            room.getRoomId(), finalQuestions.size(), totalQuestions);
                }
            } catch (Exception e) {
                logger.error("Error generating questions for room {}: {}", room.getRoomId(), e.getMessage());
            }
        });
    }
    
    public MultiplayerRoom joinRoom(String roomId, Long userId, String userName) {
        MultiplayerRoom room = rooms.get(roomId);
        
        if (room == null) {
            throw new IllegalArgumentException("Room not found");
        }
        
        if (room.getStatus() != RoomStatus.WAITING) {
            throw new IllegalArgumentException("Game already started");
        }
        
        if (room.getPlayers().size() >= room.getMaxPlayers()) {
            throw new IllegalArgumentException("Room is full");
        }
        
        if (room.isPlayerInRoom(userId)) {
            return room;
        }
        
        Player player = Player.builder()
                .id(userId)
                .name(userName)
                .score(0)
                .correctAnswers(0)
                .answered(false)
                .joinedAt(System.currentTimeMillis())
                .build();
        
        room.addPlayer(player);
        userRoomMap.put(userId, roomId);
        
        logger.info("Player {} joined room {}", userName, roomId);
        
        return room;
    }
    
    public void leaveRoom(String roomId, Long userId) {
        MultiplayerRoom room = rooms.get(roomId);
        
        if (room != null) {
            room.removePlayer(userId);
            userRoomMap.remove(userId);
            
            if (room.isHost(userId) && room.getStatus() == RoomStatus.WAITING) {
                rooms.remove(roomId);
                logger.info("Room {} closed - host left", roomId);
            }
            
            if (room.getPlayers().isEmpty()) {
                cancelRoomSchedule(roomId);
                rooms.remove(roomId);
                logger.info("Room {} removed - empty", roomId);
            }
        }
    }
    
    public void startGame(String roomId) {
        MultiplayerRoom room = rooms.get(roomId);
        
        if (room == null) {
            throw new IllegalArgumentException("Room not found");
        }
        
        if (room.getStatus() != RoomStatus.WAITING) {
            throw new IllegalArgumentException("Game already started");
        }
        
        if (room.getQuestions().isEmpty()) {
            throw new IllegalArgumentException("Questions not ready yet. Please wait...");
        }
        
        room.setCurrentQuestionIndex(0);
        room.setStatus(RoomStatus.STARTED);
        room.setStartTime(LocalDateTime.now());
        room.setCanSubmitAnswer(true);
        
        logger.info("Game started in room {} with {} questions, starting at index 0", roomId, room.getQuestions().size());
    }
    
    public synchronized boolean submitAnswer(String roomId, Long playerId, String answer) {
        MultiplayerRoom room = rooms.get(roomId);
        
        if (room == null) {
            logger.warn("submitAnswer: Room not found - {}", roomId);
            return false;
        }
        
        if (!room.isCanSubmitAnswer()) {
            logger.warn("Answer rejected - submissions closed for room {}", roomId);
            return false;
        }
        
        Player player = room.getPlayer(playerId);
        if (player == null) {
            logger.warn("submitAnswer: Player not found - {}", playerId);
            return false;
        }
        if (player.isAnswered()) {
            logger.warn("Answer rejected - player already answered - {}", playerId);
            return false;
        }
        
        player.setAnswered(true);
        player.setSelectedAnswer(answer);
        
        QuizQuestion currentQuestion = room.getCurrentQuestion();
        boolean isCorrect = false;
        if (currentQuestion != null) {
            isCorrect = isCorrectAnswer(answer, currentQuestion.getCorrectAnswer());
            logger.info("Checking answer for player {}: userAnswer='{}', correctAnswer='{}', isCorrect={}", 
                player.getName(), answer, currentQuestion.getCorrectAnswer(), isCorrect);
            if (isCorrect) {
                int pointsEarned = currentQuestion.getMarks();
                player.setScore(player.getScore() + pointsEarned);
                player.setCorrectAnswers(player.getCorrectAnswers() + 1);
                room.getScores().put(playerId, player.getScore());
                logger.info("Player {} answered correctly! Points: {}, Total Score: {}, Correct Answers: {}", 
                    player.getName(), pointsEarned, player.getScore(), player.getCorrectAnswers());
            } else {
                logger.info("Player {} answered incorrectly. Correct answer: {}", player.getName(), currentQuestion.getCorrectAnswer());
            }
        }
        
        logger.info("Answer submitted by player {} in room {}", playerId, roomId);
        
        return true;
    }
    
    public boolean allPlayersAnswered(String roomId) {
        MultiplayerRoom room = rooms.get(roomId);
        
        if (room == null) {
            return true;
        }
        
        return room.getPlayers().stream().allMatch(Player::isAnswered);
    }
    
    public synchronized boolean nextQuestion(String roomId) {
        MultiplayerRoom room = rooms.get(roomId);
        
        if (room == null) {
            return false;
        }
        
        room.getPlayers().forEach(p -> p.setAnswered(false));
        
        int nextIndex = room.getCurrentQuestionIndex() + 1;
        
        if (nextIndex >= room.getQuestions().size()) {
            finishGame(roomId);
            return false;
        }
        
        room.setCurrentQuestionIndex(nextIndex);
        room.setCanSubmitAnswer(true);
        
        return true;
    }
    
    public void finishGame(String roomId) {
        MultiplayerRoom room = rooms.get(roomId);
        
        if (room == null || room.getStatus() == RoomStatus.FINISHED) {
            logger.warn("Game already finished or room not found for: {}", roomId);
            return;
        }
        
        room.setStatus(RoomStatus.FINISHED);
        
        logger.info("Game finishing for room {}. Player scores:", roomId);
        for (Player p : room.getPlayers()) {
            logger.info("  Player: {}, Score: {}, Correct Answers: {}", 
                p.getName(), p.getScore(), p.getCorrectAnswers());
        }
        
        saveGameResults(room);
        
        scheduler.schedule(() -> {
            rooms.remove(roomId);
            room.getPlayers().forEach(p -> userRoomMap.remove(p.getId()));
            logger.info("Room {} cleaned up", roomId);
        }, 5, TimeUnit.MINUTES);
        
        logger.info("Game finished in room {}", roomId);
    }
    
    public MultiplayerRoom getRoom(String roomId) {
        return rooms.get(roomId);
    }
    
    public MultiplayerRoom getRoomByUser(Long userId) {
        String roomId = userRoomMap.get(userId);
        return roomId != null ? rooms.get(roomId) : null;
    }
    
    public List<MultiplayerRoom> getWaitingRooms() {
        return rooms.values().stream()
                .filter(r -> r.getStatus() == RoomStatus.WAITING)
                .collect(Collectors.toList());
    }
    
    public void scheduleQuestionTimer(String roomId, int durationSeconds, Runnable onExpiry) {
        cancelRoomSchedule(roomId);
        
        ScheduledFuture<?> future = scheduler.schedule(() -> {
            synchronized (this) {
                MultiplayerRoom room = rooms.get(roomId);
                if (room != null && room.getStatus() == RoomStatus.STARTED) {
                    room.setCanSubmitAnswer(false);
                    onExpiry.run();
                }
            }
        }, durationSeconds, TimeUnit.SECONDS);
        
        roomSchedules.put(roomId, future);
    }
    
    public void cancelRoomSchedule(String roomId) {
        ScheduledFuture<?> future = roomSchedules.remove(roomId);
        if (future != null) {
            future.cancel(false);
        }
    }
    
    public List<Player> getLeaderboard(String roomId) {
        MultiplayerRoom room = rooms.get(roomId);
        
        if (room == null) {
            return Collections.emptyList();
        }
        
        return room.getPlayers().stream()
                .sorted((p1, p2) -> Integer.compare(p2.getScore(), p1.getScore()))
                .collect(Collectors.toList());
    }
    
    private String generateRoomId() {
        String roomId;
        do {
            roomId = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (rooms.containsKey(roomId));
        return roomId;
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
    
    private void saveGameResults(MultiplayerRoom room) {
        try {
            for (Player player : room.getPlayers()) {
                Optional<User> userOpt = userRepository.findById(player.getId());
                if (userOpt.isPresent()) {
                    User user = userOpt.get();
                    
                    int xpEarned = player.getScore() * 2 + player.getCorrectAnswers() * 5;
                    int currentXp = user.getXpPoints() != null ? user.getXpPoints() : 0;
                    user.setXpPoints(currentXp + xpEarned);
                    userRepository.save(user);
                    
                    logger.info("Saved results for player {} - Score: {}, CorrectAnswers: {}, XP: {}", 
                               player.getName(), player.getScore(), player.getCorrectAnswers(), xpEarned);
                }
            }
        } catch (Exception e) {
            logger.error("Error saving game results: {}", e.getMessage(), e);
        }
    }
}
