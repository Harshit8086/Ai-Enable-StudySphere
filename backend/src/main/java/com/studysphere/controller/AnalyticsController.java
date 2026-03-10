package com.studysphere.controller;

import com.studysphere.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getDashboard(Authentication authentication) {
        return ResponseEntity.ok(analyticsService.getUserDashboard(authentication.getName()));
    }

    @GetMapping("/distribution")
    public ResponseEntity<Map<String, Object>> getDistribution(Authentication authentication) {
        return ResponseEntity.ok(analyticsService.getSubjectDistribution(authentication.getName()));
    }

    @GetMapping("/weak-topics")
    public ResponseEntity<Map<String, Object>> getWeakTopics(Authentication authentication) {
        return ResponseEntity.ok(analyticsService.getWeakTopics(authentication.getName()));
    }

    @GetMapping("/subject-mastery")
    public ResponseEntity<Map<String, Object>> getSubjectMastery(Authentication authentication) {
        return ResponseEntity.ok(analyticsService.getSubjectMastery(authentication.getName()));
    }

    @GetMapping("/performance-summary")
    public ResponseEntity<Map<String, Object>> getPerformanceSummary(Authentication authentication) {
        return ResponseEntity.ok(analyticsService.getPerformanceSummary(authentication.getName()));
    }
}
