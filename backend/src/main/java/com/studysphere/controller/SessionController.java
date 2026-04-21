package com.studysphere.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.dto.StudyFlowSessionDto;
import com.studysphere.service.StudyFlowSessionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/session")
@RequiredArgsConstructor
public class SessionController {

    private final StudyFlowSessionService sessionService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostMapping("/create")
    public ResponseEntity<StudyFlowSessionDto> createSession(
            @RequestParam("subject") String subject,
            @RequestParam("topics") String topicsJson,
            @RequestParam(value = "youtubeUrl", required = false) String youtubeUrl,
            @RequestParam(value = "uploadFile", required = false) MultipartFile uploadFile,
            Authentication authentication) throws JsonProcessingException {

        List<String> topics = objectMapper.readValue(topicsJson, List.class);
        return ResponseEntity
                .ok(sessionService.createSession(subject, topics, youtubeUrl, uploadFile, authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<StudyFlowSessionDto> getSessionById(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(sessionService.getSessionById(id, authentication.getName()));
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<StudyFlowSessionDto> updateSession(
            @PathVariable Long id,
            @RequestBody StudyFlowSessionDto updateDto,
            Authentication authentication) {
        return ResponseEntity.ok(sessionService.updateSession(id, updateDto, authentication.getName()));
    }

    @GetMapping("/all")
    public ResponseEntity<List<StudyFlowSessionDto>> getAllSessions(Authentication authentication) {
        return ResponseEntity.ok(sessionService.getAllSessions(authentication.getName()));
    }
}
