package com.studysphere.controller;

import com.studysphere.dto.SubjectDto;
import com.studysphere.service.SubjectService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/subjects")
public class SubjectController {

    private final SubjectService subjectService;

    public SubjectController(SubjectService subjectService) {
        this.subjectService = subjectService;
    }

    @PostMapping
    public ResponseEntity<SubjectDto> createSubject(@RequestBody SubjectDto subjectDto, Authentication authentication) {
        return ResponseEntity.ok(subjectService.createSubject(subjectDto, authentication.getName()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SubjectDto> updateSubject(@PathVariable Long id, @RequestBody SubjectDto subjectDto,
            Authentication authentication) {
        return ResponseEntity.ok(subjectService.updateSubject(id, subjectDto, authentication.getName()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSubject(@PathVariable Long id, Authentication authentication) {
        subjectService.deleteSubject(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public ResponseEntity<List<SubjectDto>> getAllSubjects(Authentication authentication) {
        return ResponseEntity.ok(subjectService.getAllSubjects(authentication.getName()));
    }
}
