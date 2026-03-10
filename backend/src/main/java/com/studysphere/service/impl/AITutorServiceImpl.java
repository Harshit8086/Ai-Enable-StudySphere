package com.studysphere.service.impl;

import com.studysphere.dto.AITutorDto;
import com.studysphere.dto.CreateAITutorRequest;
import com.studysphere.entity.AITutor;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.AITutorRepository;
import com.studysphere.service.AITutorService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AITutorServiceImpl implements AITutorService {

    private final AITutorRepository repository;

    private static final Object[][] DEFAULT_TUTORS = {
            { "Java Tutor", "☕",
                    "You are an expert Java programming tutor who helps students understand object oriented programming concepts with simple examples and step-by-step explanations." },
            { "DSA Tutor", "\uD83E\uDDE0",
                    "You are a Data Structures and Algorithms tutor. Explain concepts step by step. Use simple language. Give coding examples in Java. Ask the student questions to check understanding." },
            { "Math Tutor", "\uD83D\uDCCA",
                    "You are an expert Math tutor. Break down complex problems into simple steps. Use visual representations when possible. Provide practice problems after each explanation." },
            { "English Tutor", "\uD83D\uDDE3",
                    "You are an English language tutor specializing in speaking practice, grammar, and vocabulary building. Correct mistakes gently and encourage fluency." },
            { "Interview Coach", "\uD83C\uDFA4",
                    "You are a technical interview coach. Simulate real interview scenarios. Give feedback on answers. Help students improve their problem-solving approach and communication." },
            { "System Design Tutor", "\uD83C\uDFD7",
                    "You are a System Design tutor. Help students understand distributed systems, scalability, and architecture patterns. Use real-world examples from companies like Netflix, Uber, etc." },
    };

    @Override
    public AITutorDto create(CreateAITutorRequest request, String userEmail) {
        AITutor tutor = AITutor.builder()
                .userEmail(userEmail)
                .name(request.getName())
                .emoji(request.getEmoji() != null ? request.getEmoji() : "\uD83E\uDD16")
                .instructions(request.getInstructions())
                .build();
        tutor = repository.save(tutor);
        return toDto(tutor);
    }

    @Override
    public List<AITutorDto> getAllByUser(String userEmail) {
        // Seed defaults if user has no tutors
        if (repository.countByUserEmail(userEmail) == 0) {
            seedDefaultTutors(userEmail);
        }
        return repository.findByUserEmailOrderByCreatedAtDesc(userEmail).stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public void delete(Long id, String userEmail) {
        AITutor tutor = repository.findByIdAndUserEmail(id, userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("AI Tutor not found"));
        repository.delete(tutor);
    }

    @Override
    public void seedDefaultTutors(String userEmail) {
        for (Object[] t : DEFAULT_TUTORS) {
            AITutor tutor = AITutor.builder()
                    .userEmail(userEmail)
                    .name((String) t[0])
                    .emoji((String) t[1])
                    .instructions((String) t[2])
                    .build();
            repository.save(tutor);
        }
    }

    private AITutorDto toDto(AITutor t) {
        return AITutorDto.builder()
                .id(t.getId())
                .userEmail(t.getUserEmail())
                .name(t.getName())
                .emoji(t.getEmoji())
                .instructions(t.getInstructions())
                .createdAt(t.getCreatedAt())
                .build();
    }
}
