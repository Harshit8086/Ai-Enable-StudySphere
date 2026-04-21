package com.studysphere.controller;

import com.studysphere.service.AchievementService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/achievements")
public class AchievementController {

    private final AchievementService achievementService;

    public AchievementController(AchievementService achievementService) {
        this.achievementService = achievementService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getUserAchievements(Authentication authentication) {
        return ResponseEntity.ok(achievementService.getUserAchievements(authentication.getName()));
    }

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> getUserStats(Authentication authentication) {
        return ResponseEntity.ok(achievementService.getUserStats(authentication.getName()));
    }

    @GetMapping("/definitions")
    public ResponseEntity<List<Map<String, Object>>> getAchievementDefinitions() {
        return ResponseEntity.ok(achievementService.getAchievementDefinitions());
    }
}
