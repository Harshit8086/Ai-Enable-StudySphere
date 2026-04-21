package com.studysphere.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.dto.StudyFlowSessionDto;
import com.studysphere.entity.StudyFlowSession;
import com.studysphere.entity.User;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.StudyFlowSessionRepository;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.StudyFlowSessionService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StudyFlowSessionServiceImpl implements StudyFlowSessionService {

    private static final Logger logger = LoggerFactory.getLogger(StudyFlowSessionServiceImpl.class);
    private static final String VIDEO_DIR = "uploads/videos";

    private final StudyFlowSessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    @Transactional
    public StudyFlowSessionDto createSession(String subject, List<String> topics, String youtubeUrl,
            MultipartFile uploadFile, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        StudyFlowSession session = StudyFlowSession.builder()
                .subject(subject)
                .topics(topics)
                .user(user)
                .youtubeUrl(youtubeUrl)
                .build();

        if (uploadFile != null && !uploadFile.isEmpty()) {
            try {
                String videoUrl = saveUploadedFile(uploadFile);
                session.setVideoUrl(videoUrl);
            } catch (IOException e) {
                logger.error("Failed to save uploaded file", e);
                throw new RuntimeException("Could not save uploaded file");
            }
        }

        StudyFlowSession saved = sessionRepository.save(session);
        return mapToDto(saved);
    }

    @Override
    public StudyFlowSessionDto getSessionById(Long id, String email) {
        StudyFlowSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        if (!session.getUser().getEmail().equals(email)) {
            throw new RuntimeException("Unauthorized access to session");
        }

        return mapToDto(session);
    }

    @Override
    @Transactional
    public StudyFlowSessionDto updateSession(Long id, StudyFlowSessionDto updateDto, String email) {
        StudyFlowSession session = sessionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        if (!session.getUser().getEmail().equals(email)) {
            throw new RuntimeException("Unauthorized access to session");
        }

        if (updateDto.getTranscript() != null)
            session.setTranscript(updateDto.getTranscript());
        if (updateDto.getNotes() != null)
            session.setNotes(updateDto.getNotes());
        if (updateDto.getPdfPath() != null)
            session.setPdfPath(updateDto.getPdfPath());
        if (updateDto.getVideoUrl() != null)
            session.setVideoUrl(updateDto.getVideoUrl());

        if (updateDto.getQuiz() != null) {
            try {
                session.setQuizJson(objectMapper.writeValueAsString(updateDto.getQuiz()));
            } catch (JsonProcessingException e) {
                logger.error("Failed to serialize quiz", e);
            }
        }

        StudyFlowSession saved = sessionRepository.save(session);
        return mapToDto(saved);
    }

    @Override
    public List<StudyFlowSessionDto> getAllSessions(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        return sessionRepository.findByUserOrderByCreatedAtDesc(user).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    private String saveUploadedFile(MultipartFile file) throws IOException {
        Path videoPath = Paths.get(VIDEO_DIR).toAbsolutePath().normalize();
        Files.createDirectories(videoPath);
        String uniqueName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
        File dest = new File(videoPath.toFile(), uniqueName);
        file.transferTo(dest);
        return dest.getAbsolutePath();
    }

    private StudyFlowSessionDto mapToDto(StudyFlowSession session) {
        Object quiz = null;
        if (session.getQuizJson() != null) {
            try {
                quiz = objectMapper.readValue(session.getQuizJson(), Object.class);
            } catch (IOException e) {
                logger.error("Failed to parse quiz JSON", e);
            }
        }

        return StudyFlowSessionDto.builder()
                .id(session.getId())
                .subject(session.getSubject())
                .topics(session.getTopics())
                .youtubeUrl(session.getYoutubeUrl())
                .videoUrl(session.getVideoUrl())
                .transcript(session.getTranscript())
                .notes(session.getNotes())
                .quiz(quiz)
                .pdfPath(session.getPdfPath())
                .createdAt(session.getCreatedAt())
                .thumbnailUrl(session.getYoutubeUrl() != null ? getYoutubeThumbnail(session.getYoutubeUrl()) : null)
                .build();
    }

    private String getYoutubeThumbnail(String url) {
        // Basic parser for youtube thumbnail
        if (url == null || url.isEmpty())
            return null;
        // Simplified extraction logic (same as frontend)
        try {
            java.util.regex.Pattern pattern = java.util.regex.Pattern
                    .compile("(?:v=|youtu\\.be/|embed/)([a-zA-Z0-9_-]{11})");
            java.util.regex.Matcher matcher = pattern.matcher(url);
            if (matcher.find()) {
                return "https://img.youtube.com/vi/" + matcher.group(1) + "/mqdefault.jpg";
            }
        } catch (Exception e) {
        }
        return null;
    }
}
