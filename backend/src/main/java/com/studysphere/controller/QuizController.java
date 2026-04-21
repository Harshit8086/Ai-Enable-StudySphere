package com.studysphere.controller;

import com.studysphere.dto.PagedResponse;
import com.studysphere.dto.PerformanceSummaryDTO;
import com.studysphere.dto.QuizAttemptDetailDTO;
import com.studysphere.dto.QuizAttemptRequestDTO;
import com.studysphere.dto.QuizAttemptResponseDTO;
import com.studysphere.dto.QuizGenerationRequestDTO;
import com.studysphere.dto.QuizHistoryDTO;
import com.studysphere.dto.QuizResponseDTO;
import com.studysphere.entity.Difficulty;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.QuizHistoryService;
import com.studysphere.service.QuizService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/quizzes")
public class QuizController {

    private static final Logger logger = LoggerFactory.getLogger(QuizController.class);

    private final QuizService quizService;
    private final QuizHistoryService quizHistoryService;
    private final UserRepository userRepository;

    public QuizController(QuizService quizService, QuizHistoryService quizHistoryService, UserRepository userRepository) {
        this.quizService = quizService;
        this.quizHistoryService = quizHistoryService;
        this.userRepository = userRepository;
    }

    @PostMapping("/generate")
    public ResponseEntity<QuizResponseDTO> generateQuiz(
            @Valid @RequestBody QuizGenerationRequestDTO request,
            Authentication authentication) {
        
        String email = authentication.getName();
        logger.info("Generating quiz for user: {}", email);
        
        QuizResponseDTO response = quizService.generateQuiz(request, email);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{quizId}")
    public ResponseEntity<QuizResponseDTO> getQuiz(@PathVariable Long quizId) {
        logger.info("Fetching quiz with id: {}", quizId);
        
        QuizResponseDTO response = quizService.getQuizById(quizId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/history")
    public ResponseEntity<PagedResponse<QuizHistoryDTO>> getQuizHistory(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) Difficulty difficulty) {
        
        String email = authentication.getName();
        logger.info("Fetching quiz history for user: {}, page: {}, size: {}", email, page, size);
        
        var user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        PagedResponse<QuizHistoryDTO> response = quizHistoryService.getUserQuizHistory(
                user.getId(), page, size, subjectId, difficulty);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/history/{attemptId}")
    public ResponseEntity<QuizAttemptDetailDTO> getQuizAttemptDetails(
            @PathVariable Long attemptId,
            Authentication authentication) {
        
        String email = authentication.getName();
        logger.info("Fetching quiz attempt details for user: {}, attemptId: {}", email, attemptId);
        
        var user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        QuizAttemptDetailDTO response = quizHistoryService.getQuizAttemptDetails(attemptId, user.getId());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/submit")
    public ResponseEntity<QuizAttemptResponseDTO> submitQuizAttempt(
            @Valid @RequestBody QuizAttemptRequestDTO request,
            Authentication authentication) {
        
        String email = authentication.getName();
        logger.info("Submitting quiz attempt for user: {}, quiz: {}", email, request.getQuizId());
        
        QuizAttemptResponseDTO response = quizService.submitQuizAttempt(request, email);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/performance-summary")
    public ResponseEntity<PerformanceSummaryDTO> getPerformanceSummary(Authentication authentication) {
        String email = authentication.getName();
        logger.info("Fetching performance summary for user: {}", email);
        
        PerformanceSummaryDTO response = quizService.getPerformanceSummary(email);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<List<QuizResponseDTO>> getAllQuizzes(Authentication authentication) {
        String email = authentication.getName();
        logger.info("Fetching all quizzes for user: {}", email);
        
        var user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        List<QuizResponseDTO> response = quizService.getAllQuizzesByUserId(user.getId());
        return ResponseEntity.ok(response);
    }
}
