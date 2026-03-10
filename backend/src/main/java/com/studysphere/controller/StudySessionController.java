package com.studysphere.controller;

import com.studysphere.dto.StudySessionDto;
import com.studysphere.service.StudySessionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sessions")
public class StudySessionController {

    private final StudySessionService studySessionService;

    public StudySessionController(StudySessionService studySessionService) {
        this.studySessionService = studySessionService;
    }

    @PostMapping("/subject/{subjectId}")
    public ResponseEntity<StudySessionDto> saveSession(@PathVariable Long subjectId,
            @RequestParam Integer durationMinutes, Authentication authentication) {
        return ResponseEntity
                .ok(studySessionService.saveStudySession(subjectId, durationMinutes, authentication.getName()));
    }

    @GetMapping
    public ResponseEntity<List<StudySessionDto>> getAllSessions(Authentication authentication) {
        return ResponseEntity.ok(studySessionService.getAllSessions(authentication.getName()));
    }

    @GetMapping("/analytics/weekly")
    public ResponseEntity<Map<String, Object>> getWeeklyAnalytics(Authentication authentication) {
        return ResponseEntity.ok(studySessionService.getWeeklyAnalytics(authentication.getName()));
    }

    @GetMapping("/analytics/monthly")
    public ResponseEntity<Map<String, Object>> getMonthlyAnalytics(Authentication authentication) {
        return ResponseEntity.ok(studySessionService.getMonthlyAnalytics(authentication.getName()));
    }
}
