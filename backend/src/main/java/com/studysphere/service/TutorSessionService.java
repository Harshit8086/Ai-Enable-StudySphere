package com.studysphere.service;

import com.studysphere.dto.CreateTutorSessionRequest;
import com.studysphere.dto.TutorSessionDto;

import java.util.List;

public interface TutorSessionService {
    TutorSessionDto create(CreateTutorSessionRequest request, String userEmail);

    List<TutorSessionDto> getAllByUser(String userEmail);

    TutorSessionDto getById(Long id, String userEmail);

    TutorSessionDto updateStatus(Long id, String status, String userEmail);

    TutorSessionDto update(Long id, TutorSessionDto dto, String userEmail);

    void delete(Long id, String userEmail);
}
