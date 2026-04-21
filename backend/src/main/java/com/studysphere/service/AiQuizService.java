package com.studysphere.service;

import com.studysphere.dto.QuestionDTO;

import java.util.List;

public interface AiQuizService {
    List<QuestionDTO> generateQuestions(String subjectName, List<String> topicNames, String difficulty,
            int numberOfQuestions, List<String> existingQuestions);
}
