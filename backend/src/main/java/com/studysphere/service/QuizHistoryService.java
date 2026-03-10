package com.studysphere.service;

import com.studysphere.dto.PagedResponse;
import com.studysphere.dto.QuizAttemptDetailDTO;
import com.studysphere.dto.QuizHistoryDTO;
import com.studysphere.entity.Difficulty;

public interface QuizHistoryService {
    PagedResponse<QuizHistoryDTO> getUserQuizHistory(Long userId, int page, int size, Long subjectId, Difficulty difficulty);
    QuizAttemptDetailDTO getQuizAttemptDetails(Long attemptId, Long userId);
}
