package com.studysphere.service;

import com.studysphere.dto.QuestionExplanationDTO;
import com.studysphere.dto.Quiz3DReviewDataDTO;

import java.util.List;

public interface AiExplanationService {
    
    String generateExplanation(String questionText, String correctAnswer, String userAnswer);
    
    String generateImprovementSuggestion(String questionText, String correctAnswer, String userAnswer);
    
    void generateExplanationsForAttempt(Long attemptId, Long userId);
    
    List<QuestionExplanationDTO> getExplanationsForAttempt(Long attemptId, Long userId);
    
    Quiz3DReviewDataDTO get3DReviewData(Long attemptId, Long userId);
}
