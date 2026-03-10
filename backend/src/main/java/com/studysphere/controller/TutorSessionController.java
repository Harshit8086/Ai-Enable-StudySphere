package com.studysphere.controller;

import com.studysphere.dto.CreateTutorSessionRequest;
import com.studysphere.dto.TutorSessionDto;
import com.studysphere.service.TutorSessionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tutor-sessions")
@RequiredArgsConstructor
public class TutorSessionController {

    private final TutorSessionService tutorSessionService;

    @PostMapping
    public ResponseEntity<TutorSessionDto> create(
            @RequestBody CreateTutorSessionRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(tutorSessionService.create(request, authentication.getName()));
    }

    @GetMapping
    public ResponseEntity<List<TutorSessionDto>> getAll(Authentication authentication) {
        return ResponseEntity.ok(tutorSessionService.getAllByUser(authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<TutorSessionDto> getById(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(tutorSessionService.getById(id, authentication.getName()));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<TutorSessionDto> updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            Authentication authentication) {
        return ResponseEntity.ok(
                tutorSessionService.updateStatus(id, body.get("status"), authentication.getName()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TutorSessionDto> update(
            @PathVariable Long id,
            @RequestBody TutorSessionDto dto,
            Authentication authentication) {
        return ResponseEntity.ok(tutorSessionService.update(id, dto, authentication.getName()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            Authentication authentication) {
        tutorSessionService.delete(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
