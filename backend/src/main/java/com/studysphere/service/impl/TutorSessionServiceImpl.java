package com.studysphere.service.impl;

import com.studysphere.dto.CreateTutorSessionRequest;
import com.studysphere.dto.TutorSessionDto;
import com.studysphere.entity.TutorSession;
import com.studysphere.entity.TutorSessionStatus;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.TutorSessionRepository;
import com.studysphere.service.TutorSessionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TutorSessionServiceImpl implements TutorSessionService {

    private final TutorSessionRepository repository;

    @Override
    public TutorSessionDto create(CreateTutorSessionRequest request, String userEmail) {
        TutorSession session = TutorSession.builder()
                .userEmail(userEmail)
                .title(request.getTitle())
                .tutorName(request.getTutorName())
                .status(TutorSessionStatus.UPCOMING)
                .build();
        session = repository.save(session);
        return toDto(session);
    }

    @Override
    public List<TutorSessionDto> getAllByUser(String userEmail) {
        return repository.findByUserEmailOrderByCreatedAtDesc(userEmail).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public TutorSessionDto getById(Long id, String userEmail) {
        TutorSession session = repository.findByIdAndUserEmail(id, userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor session not found"));
        return toDto(session);
    }

    @Override
    public TutorSessionDto updateStatus(Long id, String status, String userEmail) {
        TutorSession session = repository.findByIdAndUserEmail(id, userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor session not found"));

        TutorSessionStatus newStatus = TutorSessionStatus.valueOf(status.toUpperCase());
        session.setStatus(newStatus);
        session = repository.save(session);
        return toDto(session);
    }

    @Override
    public TutorSessionDto update(Long id, TutorSessionDto dto, String userEmail) {
        TutorSession session = repository.findByIdAndUserEmail(id, userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor session not found"));

        if (dto.getStatus() != null)
            session.setStatus(TutorSessionStatus.valueOf(dto.getStatus().toUpperCase()));
        if (dto.getDuration() != null)
            session.setDuration(dto.getDuration());
        if (dto.getSummary() != null)
            session.setSummary(dto.getSummary());
        if (dto.getConcepts() != null)
            session.setConcepts(dto.getConcepts());
        if (dto.getTranscript() != null)
            session.setTranscript(dto.getTranscript());
        if (dto.getQuizJson() != null)
            session.setQuizJson(dto.getQuizJson());
        if (dto.getAiCallSessionId() != null)
            session.setAiCallSessionId(dto.getAiCallSessionId());

        session = repository.save(session);
        return toDto(session);
    }

    @Override
    public void delete(Long id, String userEmail) {
        TutorSession session = repository.findByIdAndUserEmail(id, userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Tutor session not found"));
        repository.delete(session);
    }

    private TutorSessionDto toDto(TutorSession s) {
        return TutorSessionDto.builder()
                .id(s.getId())
                .userEmail(s.getUserEmail())
                .title(s.getTitle())
                .tutorName(s.getTutorName())
                .status(s.getStatus().name())
                .duration(s.getDuration())
                .summary(s.getSummary())
                .concepts(s.getConcepts())
                .transcript(s.getTranscript())
                .quizJson(s.getQuizJson())
                .aiCallSessionId(s.getAiCallSessionId())
                .createdAt(s.getCreatedAt())
                .updatedAt(s.getUpdatedAt())
                .build();
    }
}
