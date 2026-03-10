package com.studysphere.service;

import com.studysphere.dto.PerformanceSummaryDTO;
import com.studysphere.dto.QuizAttemptRequestDTO;
import com.studysphere.dto.QuizAttemptResponseDTO;
import com.studysphere.dto.QuizGenerationRequestDTO;
import com.studysphere.dto.QuizResponseDTO;

import java.util.List;

public interface QuizService {
    QuizResponseDTO generateQuiz(QuizGenerationRequestDTO request, String email);
    QuizResponseDTO getQuizById(Long quizId);
    List<QuizResponseDTO> getQuizHistory(String email);
    List<QuizResponseDTO> getAllQuizzesByUserId(Long userId);
    QuizAttemptResponseDTO submitQuizAttempt(QuizAttemptRequestDTO request, String email);
    PerformanceSummaryDTO getPerformanceSummary(String email);
}
