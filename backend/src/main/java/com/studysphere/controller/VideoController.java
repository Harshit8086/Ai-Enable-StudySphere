package com.studysphere.controller;

import com.studysphere.dto.VideoResponseDTO;
import com.studysphere.service.VideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/video")
@RequiredArgsConstructor
public class VideoController {

    private final VideoService videoService;

    @PostMapping("/process")
    public ResponseEntity<VideoResponseDTO> processVideo(
            @RequestParam(value = "youtubeUrl", required = false) String youtubeUrl,
            @RequestParam(value = "uploadFile", required = false) MultipartFile uploadFile,
            Authentication authentication) {
        return ResponseEntity.ok(videoService.processVideo(youtubeUrl, uploadFile, authentication.getName()));
    }

    @GetMapping("/{id}/notes")
    public ResponseEntity<VideoResponseDTO> getVideoNotes(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(videoService.getVideoById(id, authentication.getName()));
    }

    @PostMapping("/{id}/generate-notes")
    public ResponseEntity<VideoResponseDTO> generateNotes(
            @PathVariable Long id,
            Authentication authentication) {
        return ResponseEntity.ok(videoService.generateNotes(id, authentication.getName()));
    }

    @GetMapping("/{id}/download-pdf")
    public ResponseEntity<byte[]> downloadPdf(
            @PathVariable Long id,
            Authentication authentication) {
        byte[] pdfContent = videoService.downloadPdf(id, authentication.getName());
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"study_notes_" + id + ".pdf\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfContent);
    }

    @GetMapping("/my-videos")
    public ResponseEntity<List<VideoResponseDTO>> getUserVideos(Authentication authentication) {
        return ResponseEntity.ok(videoService.getUserVideos(authentication.getName()));
    }

    @PostMapping("/{id}/generate-quiz")
    public ResponseEntity<String> generateQuiz(
            @PathVariable Long id,
            @RequestBody(required = false) List<String> existingQuestions,
            Authentication authentication) {
        return ResponseEntity.ok(videoService.generateQuizFromNotes(id, existingQuestions, authentication.getName()));
    }

    @PostMapping("/generate-quiz-from-context")
    public ResponseEntity<String> generateQuizFromContext(
            @RequestBody java.util.Map<String, Object> request,
            Authentication authentication) {
        String notes = (String) request.get("notes");
        List<String> existingQuestions = (List<String>) request.get("existingQuestions");
        return ResponseEntity.ok(videoService.generateQuizFromContent(notes, existingQuestions));
    }

    @PostMapping("/generate-pdf-from-context")
    public ResponseEntity<byte[]> generatePdfFromContext(
            @RequestBody java.util.Map<String, String> request) {
        String notes = request.get("notes");
        if (notes == null || notes.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        
        byte[] pdfContent = videoService.generatePdfFromContext(notes);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"study_notes_dynamic.pdf\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdfContent);
    }
}
