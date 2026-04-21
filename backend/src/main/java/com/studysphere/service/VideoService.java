package com.studysphere.service;

import com.studysphere.dto.VideoResponseDTO;
import com.studysphere.entity.Video;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface VideoService {
    VideoResponseDTO processVideo(String youtubeUrl, MultipartFile uploadFile, String email);

    VideoResponseDTO generateNotes(Long videoId, String email);

    byte[] downloadPdf(Long videoId, String email);

    VideoResponseDTO getVideoById(Long videoId, String email);

    List<VideoResponseDTO> getUserVideos(String email);

    String generateQuizFromNotes(Long videoId, List<String> existingQuestions, String email);

    String generateQuizFromContent(String content, List<String> existingQuestions);
    byte[] generatePdfFromContext(String notes);
}
