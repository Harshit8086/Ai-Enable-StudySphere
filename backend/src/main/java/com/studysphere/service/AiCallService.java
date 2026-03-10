package com.studysphere.service;

import com.studysphere.dto.AiCallMessageDto;
import com.studysphere.dto.AiCallSessionDto;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface AiCallService {
    AiCallSessionDto startSession(String sessionId, String userEmail, String videoTitle, String notes, String quizJson,
            String tutorInstructions);

    AiCallMessageDto sendAudio(String sessionId, MultipartFile audioFile, String userEmail);

    List<AiCallMessageDto> getHistory(String sessionId, String userEmail);
}
