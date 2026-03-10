package com.studysphere.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.dto.AiCallMessageDto;
import com.studysphere.dto.AiCallSessionDto;
import com.studysphere.entity.AiCallMessage;
import com.studysphere.entity.AiCallSession;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.AiCallMessageRepository;
import com.studysphere.repository.AiCallSessionRepository;
import com.studysphere.service.AiCallService;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.FileOutputStream;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AiCallServiceImpl implements AiCallService {

    private static final Logger logger = LoggerFactory.getLogger(AiCallServiceImpl.class);

    private final AiCallSessionRepository sessionRepository;
    private final AiCallMessageRepository messageRepository;
    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public AiCallSessionDto startSession(String sessionId, String userEmail, String videoTitle, String notes,
            String quizJson,
            String tutorInstructions) {

        AiCallSession session = sessionRepository.findBySessionId(sessionId).orElse(null);
        if (session == null) {
            session = AiCallSession.builder()
                    .sessionId(sessionId != null ? sessionId : UUID.randomUUID().toString())
                    .userEmail(userEmail)
                    .videoTitle(videoTitle)
                    .notes(notes)
                    .quizJson(quizJson)
                    .tutorInstructions(tutorInstructions)
                    .build();
            session = sessionRepository.save(session);
        }

        return mapToSessionDto(session);
    }

    @Override
    public AiCallMessageDto sendAudio(String sessionId, MultipartFile audioFile, String userEmail) {
        AiCallSession session = sessionRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        if (!session.getUserEmail().equals(userEmail)) {
            throw new RuntimeException("Unauthorized session access");
        }

        File tempFile = null;
        try {
            tempFile = File.createTempFile("ai_call_", ".wav");
            try (FileOutputStream fos = new FileOutputStream(tempFile)) {
                fos.write(audioFile.getBytes());
            }

            // Call Python service
            String url = "http://localhost:8000/ai-tutor";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("sessionId", session.getSessionId());
            body.add("audio", new FileSystemResource(tempFile));
            if (session.getVideoTitle() != null)
                body.add("videoTitle", session.getVideoTitle());
            if (session.getNotes() != null)
                body.add("notes", session.getNotes());
            if (session.getQuizJson() != null)
                body.add("quizJson", session.getQuizJson());
            if (session.getTutorInstructions() != null)
                body.add("tutorInstructions", session.getTutorInstructions());

            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
            String response = restTemplate.postForObject(url, requestEntity, String.class);
            JsonNode jsonNode = objectMapper.readTree(response);

            if (jsonNode.has("error")) {
                throw new RuntimeException("AI service error: " + jsonNode.get("error").asText());
            }

            String transcript = jsonNode.path("transcript").asText();
            String answer = jsonNode.path("answer").asText();
            String audioBase64 = jsonNode.path("audio").asText();
            String audioFormat = jsonNode.path("audioFormat").asText("mp3");

            // Save USER message (transcript)
            AiCallMessage userMsg = AiCallMessage.builder()
                    .session(session)
                    .role("USER")
                    .transcriptText(transcript)
                    .build();
            messageRepository.save(userMsg);

            // Save ASSISTANT message
            AiCallMessage assistantMsg = AiCallMessage.builder()
                    .session(session)
                    .role("ASSISTANT")
                    .answerText(answer)
                    .audioBase64(audioBase64)
                    .audioFormat(audioFormat)
                    .build();
            assistantMsg = messageRepository.save(assistantMsg);

            return mapToMessageDto(assistantMsg);

        } catch (Exception e) {
            logger.error("AI Call audio processing failed: {}", e.getMessage(), e);
            throw new RuntimeException("Processing failed: " + e.getMessage());
        } finally {
            if (tempFile != null && tempFile.exists()) {
                tempFile.delete();
            }
        }
    }

    @Override
    public List<AiCallMessageDto> getHistory(String sessionId, String userEmail) {
        AiCallSession session = sessionRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Session not found"));

        if (!session.getUserEmail().equals(userEmail)) {
            throw new RuntimeException("Unauthorized session access");
        }

        return messageRepository.findBySessionOrderByTimestampAsc(session).stream()
                .map(this::mapToMessageDto)
                .collect(Collectors.toList());
    }

    private AiCallSessionDto mapToSessionDto(AiCallSession session) {
        return AiCallSessionDto.builder()
                .id(session.getId())
                .sessionId(session.getSessionId())
                .userEmail(session.getUserEmail())
                .videoTitle(session.getVideoTitle())
                .notes(session.getNotes())
                .quizJson(session.getQuizJson())
                .createdAt(session.getCreatedAt())
                .build();
    }

    private AiCallMessageDto mapToMessageDto(AiCallMessage message) {
        return AiCallMessageDto.builder()
                .id(message.getId())
                .role(message.getRole())
                .transcriptText(message.getTranscriptText())
                .answerText(message.getAnswerText())
                .audioBase64(message.getAudioBase64())
                .audioFormat(message.getAudioFormat())
                .timestamp(message.getTimestamp())
                .build();
    }
}
