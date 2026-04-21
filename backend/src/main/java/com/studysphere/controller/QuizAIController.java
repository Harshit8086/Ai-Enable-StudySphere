package com.studysphere.controller;

import com.studysphere.dto.*;
import com.studysphere.entity.User;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.AiExplanationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/quizzes")
@Tag(name = "Quiz AI", description = "Quiz AI Explanation and 3D Review APIs")
public class QuizAIController {

    private final AiExplanationService aiExplanationService;
    private final UserRepository userRepository;

    public QuizAIController(AiExplanationService aiExplanationService, UserRepository userRepository) {
        this.aiExplanationService = aiExplanationService;
        this.userRepository = userRepository;
    }

    @GetMapping("/history/{attemptId}/explanations")
    @Operation(summary = "Get question explanations", description = "Get AI explanations for wrong answers in a quiz attempt")
    public ResponseEntity<List<QuestionExplanationDTO>> getExplanations(
            @PathVariable Long attemptId,
            Authentication authentication) {
        
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        return ResponseEntity.ok(aiExplanationService.getExplanationsForAttempt(attemptId, user.getId()));
    }

    @GetMapping("/{attemptId}/3d-review-data")
    @Operation(summary = "Get 3D review data", description = "Get structured data for 3D animated review UI")
    public ResponseEntity<Quiz3DReviewDataDTO> get3DReviewData(
            @PathVariable Long attemptId,
            Authentication authentication) {
        
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        return ResponseEntity.ok(aiExplanationService.get3DReviewData(attemptId, user.getId()));
    }
}
