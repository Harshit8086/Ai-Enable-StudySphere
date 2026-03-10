package com.studysphere.service;

import com.studysphere.dto.StudyFlowSessionDto;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

public interface StudyFlowSessionService {
    StudyFlowSessionDto createSession(String subject, List<String> topics, String youtubeUrl, MultipartFile uploadFile,
            String email);

    StudyFlowSessionDto getSessionById(Long id, String email);

    StudyFlowSessionDto updateSession(Long id, StudyFlowSessionDto updateDto, String email);

    List<StudyFlowSessionDto> getAllSessions(String email);
}
