package com.studysphere.service.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.dto.PagedResponse;
import com.studysphere.dto.QuizAttemptDetailDTO;
import com.studysphere.dto.QuizHistoryDTO;
import com.studysphere.dto.QuestionReviewDTO;
import com.studysphere.entity.Difficulty;
import com.studysphere.entity.Question;
import com.studysphere.entity.Quiz;
import com.studysphere.entity.QuizAttempt;
import com.studysphere.entity.UserAnswer;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.QuestionRepository;
import com.studysphere.repository.QuizAttemptRepository;
import com.studysphere.repository.UserAnswerRepository;
import com.studysphere.service.QuizHistoryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class QuizHistoryServiceImpl implements QuizHistoryService {

    private static final Logger logger = LoggerFactory.getLogger(QuizHistoryServiceImpl.class);

    private final QuizAttemptRepository quizAttemptRepository;
    private final UserAnswerRepository userAnswerRepository;
    private final QuestionRepository questionRepository;
    private final ObjectMapper objectMapper;

    public QuizHistoryServiceImpl(QuizAttemptRepository quizAttemptRepository,
                                   UserAnswerRepository userAnswerRepository,
                                   QuestionRepository questionRepository,
                                   ObjectMapper objectMapper) {
        this.quizAttemptRepository = quizAttemptRepository;
        this.userAnswerRepository = userAnswerRepository;
        this.questionRepository = questionRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<QuizHistoryDTO> getUserQuizHistory(Long userId, int page, int size, 
                                                              Long subjectId, Difficulty difficulty) {
        logger.info("Fetching quiz history for user: {}, page: {}, size: {}, subjectId: {}, difficulty: {}", 
                    userId, page, size, subjectId, difficulty);

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "completedAt"));
        Page<QuizAttempt> attemptPage = quizAttemptRepository.findByUserIdWithFilters(userId, subjectId, difficulty, pageable);

        List<QuizHistoryDTO> historyDTOs = attemptPage.getContent().stream()
                .map(this::mapToQuizHistoryDTO)
                .collect(Collectors.toList());

        return PagedResponse.<QuizHistoryDTO>builder()
                .content(historyDTOs)
                .page(attemptPage.getNumber())
                .size(attemptPage.getSize())
                .totalElements(attemptPage.getTotalElements())
                .totalPages(attemptPage.getTotalPages())
                .last(attemptPage.isLast())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public QuizAttemptDetailDTO getQuizAttemptDetails(Long attemptId, Long userId) {
        logger.info("Fetching quiz attempt details for attemptId: {}, userId: {}", attemptId, userId);

        QuizAttempt attempt = quizAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz attempt not found with id: " + attemptId));

        if (!attempt.getUser().getId().equals(userId)) {
            throw new ResourceNotFoundException("Quiz attempt not found");
        }

        Quiz quiz = attempt.getQuiz();
        
        List<UserAnswer> userAnswers = userAnswerRepository.findByQuizAttemptId(attemptId);
        
        List<QuestionReviewDTO> questionReviews = userAnswers.stream()
                .map(this::mapToQuestionReviewDTO)
                .collect(Collectors.toList());

        return QuizAttemptDetailDTO.builder()
                .attemptId(attempt.getId())
                .quizId(quiz.getId())
                .title(quiz.getTitle())
                .subjectName(quiz.getSubject().getName())
                .difficulty(quiz.getDifficulty())
                .timeLimitMinutes(quiz.getTimeLimitMinutes())
                .completedAt(attempt.getCompletedAt())
                .totalScore(attempt.getScore())
                .totalMarks(quiz.getTotalMarks())
                .accuracyPercentage(attempt.getAccuracyPercentage())
                .performanceLevel(attempt.getPerformanceLevel())
                .suggestedNextDifficulty(attempt.getSuggestedNextDifficulty())
                .totalQuestions(attempt.getTotalQuestions())
                .correctAnswersCount(attempt.getCorrectAnswersCount())
                .wrongAnswersCount(attempt.getWrongAnswersCount())
                .questions(questionReviews)
                .build();
    }

    private QuizHistoryDTO mapToQuizHistoryDTO(QuizAttempt attempt) {
        Quiz quiz = attempt.getQuiz();
        
        return QuizHistoryDTO.builder()
                .attemptId(attempt.getId())
                .quizId(quiz.getId())
                .title(quiz.getTitle())
                .subjectName(quiz.getSubject().getName())
                .difficulty(quiz.getDifficulty())
                .score(attempt.getScore())
                .totalMarks(quiz.getTotalMarks())
                .accuracyPercentage(attempt.getAccuracyPercentage())
                .performanceLevel(attempt.getPerformanceLevel())
                .completedAt(attempt.getCompletedAt())
                .totalQuestions(attempt.getTotalQuestions())
                .correctAnswersCount(attempt.getCorrectAnswersCount())
                .wrongAnswersCount(attempt.getWrongAnswersCount())
                .build();
    }

    private QuestionReviewDTO mapToQuestionReviewDTO(UserAnswer userAnswer) {
        Question question = userAnswer.getQuestion();
        
        List<String> options = deserializeOptions(question.getOptions());
        
        return QuestionReviewDTO.builder()
                .questionId(question.getId())
                .questionText(question.getQuestionText())
                .type(question.getType())
                .options(options)
                .selectedAnswer(userAnswer.getSelectedAnswer())
                .correctAnswer(question.getCorrectAnswer())
                .isCorrect(userAnswer.getIsCorrect())
                .marksObtained(userAnswer.getMarksObtained())
                .totalMarks(question.getMarks())
                .difficulty(question.getDifficulty())
                .build();
    }

    private List<String> deserializeOptions(String optionsJson) {
        if (optionsJson == null || optionsJson.isEmpty()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(optionsJson, new TypeReference<List<String>>() {});
        } catch (Exception e) {
            logger.warn("Failed to deserialize options: {}", e.getMessage());
            return List.of();
        }
    }
}
