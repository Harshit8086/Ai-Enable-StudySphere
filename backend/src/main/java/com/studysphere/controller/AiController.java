package com.studysphere.controller;

import com.studysphere.service.AiService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/chat")
    public ResponseEntity<Map<String, String>> chat(@RequestBody Map<String, String> request, Authentication authentication) {
        String message = request.get("message");
        String response = aiService.chat(message, authentication.getName());
        Map<String, String> result = new HashMap<>();
        result.put("response", response);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/plan/subject/{subjectId}")
    public ResponseEntity<Map<String, Object>> generateStudyPlan(
            @PathVariable Long subjectId, Authentication authentication) {
        String plan = aiService.generateStudyPlan(subjectId, authentication.getName());
        Map<String, Object> response = new HashMap<>();
        response.put("plan", plan);
        response.put("subjectId", subjectId);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/performance")
    public ResponseEntity<Map<String, Object>> analyzePerformance(Authentication authentication) {
        return ResponseEntity.ok(aiService.analyzePerformance(authentication.getName()));
    }

    @GetMapping("/revision-schedule/subject/{subjectId}")
    public ResponseEntity<Map<String, Object>> generateRevisionSchedule(
            @PathVariable Long subjectId, Authentication authentication) {
        List<String> schedule = aiService.generateRevisionSchedule(subjectId, authentication.getName());
        Map<String, Object> response = new HashMap<>();
        response.put("schedule", schedule);
        response.put("subjectId", subjectId);
        return ResponseEntity.ok(response);
    }
}
