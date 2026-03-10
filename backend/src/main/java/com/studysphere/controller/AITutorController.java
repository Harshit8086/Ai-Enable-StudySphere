package com.studysphere.controller;

import com.studysphere.dto.AITutorDto;
import com.studysphere.dto.CreateAITutorRequest;
import com.studysphere.service.AITutorService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ai-tutors")
@RequiredArgsConstructor
public class AITutorController {

    private final AITutorService aiTutorService;

    @PostMapping
    public ResponseEntity<AITutorDto> create(
            @RequestBody CreateAITutorRequest request,
            Authentication authentication) {
        return ResponseEntity.ok(aiTutorService.create(request, authentication.getName()));
    }

    @GetMapping
    public ResponseEntity<List<AITutorDto>> getAll(Authentication authentication) {
        return ResponseEntity.ok(aiTutorService.getAllByUser(authentication.getName()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            Authentication authentication) {
        aiTutorService.delete(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
