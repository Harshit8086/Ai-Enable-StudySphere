package com.studysphere.service.impl;

import com.studysphere.service.AINoteService;
import com.studysphere.service.AiService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AINoteServiceImpl implements AINoteService {

    private final AiService aiService;

    @Override
    public String generateStructuredNotes(String transcript, String email) {
        return aiService.generateStructuredNotes(transcript);
    }
}
