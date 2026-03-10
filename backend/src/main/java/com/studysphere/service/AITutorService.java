package com.studysphere.service;

import com.studysphere.dto.AITutorDto;
import com.studysphere.dto.CreateAITutorRequest;

import java.util.List;

public interface AITutorService {
    AITutorDto create(CreateAITutorRequest request, String userEmail);

    List<AITutorDto> getAllByUser(String userEmail);

    void delete(Long id, String userEmail);

    void seedDefaultTutors(String userEmail);
}
