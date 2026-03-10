package com.studysphere.controller;

import com.studysphere.dto.AiCallMessageDto;
import com.studysphere.dto.AiCallSessionDto;
import com.studysphere.service.AiCallService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ai-call")
@RequiredArgsConstructor
public class AiCallController {

        private final AiCallService aiCallService;

        @PostMapping("/start-session")
        public ResponseEntity<AiCallSessionDto> startSession(
                        @RequestBody Map<String, String> request,
                        Authentication authentication) {

                String sessionId = request.get("sessionId");
                String videoTitle = request.get("videoTitle");
                String notes = request.get("notes");
                String quizJson = request.get("quizJson");
                String tutorInstructions = request.get("tutorInstructions");

                return ResponseEntity.ok(aiCallService.startSession(
                                sessionId, authentication.getName(), videoTitle, notes, quizJson, tutorInstructions));
        }

        @PostMapping("/send-audio")
        public ResponseEntity<AiCallMessageDto> sendAudio(
                        @RequestParam("sessionId") String sessionId,
                        @RequestParam("audio") MultipartFile audioFile,
                        Authentication authentication) {

                return ResponseEntity.ok(aiCallService.sendAudio(
                                sessionId, audioFile, authentication.getName()));
        }

        @GetMapping("/history")
        public ResponseEntity<List<AiCallMessageDto>> getHistory(
                        @RequestParam("sessionId") String sessionId,
                        Authentication authentication) {

                return ResponseEntity.ok(aiCallService.getHistory(
                                sessionId, authentication.getName()));
        }
}
