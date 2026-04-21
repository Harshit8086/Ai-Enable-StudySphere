package com.studysphere.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.dto.*;
import com.studysphere.entity.*;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.*;
import com.studysphere.service.AiExplanationService;
import com.studysphere.service.AiQuizService;
import com.studysphere.service.QuizService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class QuizServiceImpl implements QuizService {

    private static final Logger logger = LoggerFactory.getLogger(QuizServiceImpl.class);

    private final QuizRepository quizRepository;
    private final QuestionRepository questionRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final UserAnswerRepository userAnswerRepository;
    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;
    private final UserRepository userRepository;
    private final AiQuizService aiQuizService;
    private final AiExplanationService aiExplanationService;
    private final ObjectMapper objectMapper;

    public QuizServiceImpl(QuizRepository quizRepository,
            QuestionRepository questionRepository,
            QuizAttemptRepository quizAttemptRepository,
            UserAnswerRepository userAnswerRepository,
            SubjectRepository subjectRepository,
            TopicRepository topicRepository,
            UserRepository userRepository,
            AiQuizService aiQuizService,
            AiExplanationService aiExplanationService,
            ObjectMapper objectMapper) {
        this.quizRepository = quizRepository;
        this.questionRepository = questionRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.userAnswerRepository = userAnswerRepository;
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
        this.userRepository = userRepository;
        this.aiQuizService = aiQuizService;
        this.aiExplanationService = aiExplanationService;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional
    public QuizResponseDTO generateQuiz(QuizGenerationRequestDTO request, String email) {
        logger.info("Generating quiz for user: {}, subject: {}, topics: {}, difficulty: {}",
                email, request.getSubjectId(), request.getTopicIds(), request.getDifficulty());

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        Subject subject = subjectRepository.findById(request.getSubjectId())
                .orElseThrow(
                        () -> new ResourceNotFoundException("Subject not found with id: " + request.getSubjectId()));

        List<Topic> topics = topicRepository.findAllById(request.getTopicIds());
        if (topics.isEmpty()) {
            throw new ResourceNotFoundException("No topics found for the given IDs");
        }

        List<String> topicNames = topics.stream()
                .map(Topic::getTitle)
                .collect(Collectors.toList());

        List<QuestionDTO> generatedQuestions = aiQuizService.generateQuestions(
                subject.getName(),
                topicNames,
                request.getDifficulty().name(),
                request.getNumberOfQuestions(),
                null);

        int timeLimitMinutes = request.getTimeLimitMinutes() != null ? request.getTimeLimitMinutes() : 30;
        int timeLimitSeconds = calculateTimeLimitSeconds(request.getDifficulty(), generatedQuestions.size());
        int calculatedMinutes = (int) Math.ceil(timeLimitSeconds / 60.0);

        Quiz quiz = Quiz.builder()
                .title("Quiz: " + subject.getName() + " - " + String.join(", ", topicNames))
                .difficulty(request.getDifficulty())
                .totalMarks(0.0)
                .timeLimitMinutes(calculatedMinutes)
                .timeLimitSeconds(timeLimitSeconds)
                .subject(subject)
                .user(user)
                .questions(new ArrayList<>())
                .build();

        double totalMarks = 0.0;
        for (QuestionDTO qdto : generatedQuestions) {
            logger.debug("Saving question - Text: {}, CorrectAnswer: {}, Options: {}",
                    qdto.getQuestionText(), qdto.getCorrectAnswer(), qdto.getOptions());

            Question question = Question.builder()
                    .questionText(qdto.getQuestionText())
                    .type(qdto.getType())
                    .options(serializeOptions(qdto.getOptions()))
                    .correctAnswer(qdto.getCorrectAnswer())
                    .difficulty(qdto.getDifficulty())
                    .marks(qdto.getMarks())
                    .quiz(quiz)
                    .build();
            quiz.getQuestions().add(question);
            totalMarks += qdto.getMarks();
        }

        quiz.setTotalMarks(totalMarks);
        Quiz savedQuiz = quizRepository.save(quiz);

        logger.info("Quiz generated successfully with id: {}, total marks: {}", savedQuiz.getId(), totalMarks);
        return mapToQuizResponse(savedQuiz);
    }

    @Override
    public QuizResponseDTO getQuizById(Long quizId) {
        Quiz quiz = quizRepository.findById(quizId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + quizId));
        return mapToQuizResponse(quiz);
    }

    @Override
    public List<QuizResponseDTO> getQuizHistory(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        List<Quiz> quizzes = quizRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        return quizzes.stream()
                .map(this::mapToQuizResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<QuizResponseDTO> getAllQuizzesByUserId(Long userId) {
        List<Quiz> quizzes = quizRepository.findByUserIdOrderByCreatedAtDesc(userId);
        return quizzes.stream()
                .map(this::mapToQuizResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public QuizAttemptResponseDTO submitQuizAttempt(QuizAttemptRequestDTO request, String email) {
        logger.info("Submitting quiz attempt for user: {}, quiz: {}", email, request.getQuizId());

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        Quiz quiz = quizRepository.findById(request.getQuizId())
                .orElseThrow(() -> new ResourceNotFoundException("Quiz not found with id: " + request.getQuizId()));

        List<Question> questions = questionRepository.findByQuizId(request.getQuizId());

        double totalScore = 0.0;
        double totalMarks = quiz.getTotalMarks();
        int correctAnswers = 0;
        int wrongAnswers = 0;

        List<QuestionResultDTO> questionResults = new ArrayList<>();
        List<UserAnswer> userAnswersList = new ArrayList<>();

        for (Question question : questions) {
            String userAnswer = request.getAnswers().get(question.getId());
            String correctAnswer = question.getCorrectAnswer();

            logger.debug("Checking answer - User: '{}', Correct: '{}'", userAnswer, correctAnswer);

            boolean isCorrect = checkAnswer(userAnswer, correctAnswer);

            logger.debug("Is correct: {}", isCorrect);

            double marksObtained = isCorrect ? question.getMarks() : 0.0;

            if (isCorrect) {
                correctAnswers++;
            } else {
                wrongAnswers++;
            }

            totalScore += marksObtained;

            UserAnswer userAnswerEntity = UserAnswer.builder()
                    .quizAttempt(null)
                    .question(question)
                    .selectedAnswer(userAnswer != null ? userAnswer : "")
                    .isCorrect(isCorrect)
                    .marksObtained(marksObtained)
                    .build();
            userAnswersList.add(userAnswerEntity);

            questionResults.add(QuestionResultDTO.builder()
                    .questionId(question.getId())
                    .questionText(question.getQuestionText())
                    .userAnswer(userAnswer != null ? userAnswer : "")
                    .correctAnswer(correctAnswer)
                    .isCorrect(isCorrect)
                    .marksObtained(marksObtained)
                    .build());
        }

        double accuracyPercentage = totalMarks > 0 ? (totalScore / totalMarks) * 100 : 0;

        PerformanceLevel performanceLevel = calculatePerformanceLevel(accuracyPercentage);

        Difficulty suggestedDifficulty = calculateSuggestedDifficulty(performanceLevel, quiz.getDifficulty());

        QuizAttempt attempt = QuizAttempt.builder()
                .quiz(quiz)
                .user(user)
                .score(totalScore)
                .accuracyPercentage(accuracyPercentage)
                .performanceLevel(performanceLevel)
                .totalQuestions(questions.size())
                .correctAnswersCount(correctAnswers)
                .wrongAnswersCount(wrongAnswers)
                .suggestedNextDifficulty(suggestedDifficulty)
                .userAnswers(userAnswersList)
                .build();

        for (UserAnswer ua : userAnswersList) {
            ua.setQuizAttempt(attempt);
        }

        QuizAttempt savedAttempt = quizAttemptRepository.save(attempt);

        logger.info("Quiz attempt saved with id: {}, score: {}, accuracy: {}%",
                savedAttempt.getId(), totalScore, accuracyPercentage);

        try {
            aiExplanationService.generateExplanationsForAttempt(savedAttempt.getId(), user.getId());
            logger.info("Generated explanations for attempt: {}", savedAttempt.getId());
        } catch (Exception e) {
            logger.warn("Failed to generate explanations: {}", e.getMessage());
        }

        return QuizAttemptResponseDTO.builder()
                .attemptId(savedAttempt.getId())
                .quizId(quiz.getId())
                .quizTitle(quiz.getTitle())
                .score(totalScore)
                .accuracyPercentage(accuracyPercentage)
                .performanceLevel(performanceLevel)
                .suggestedNextDifficulty(suggestedDifficulty)
                .completedAt(savedAttempt.getCompletedAt())
                .questionResults(questionResults)
                .build();
    }

    @Override
    public PerformanceSummaryDTO getPerformanceSummary(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        Long userId = user.getId();
        logger.info("Getting performance summary for user: {}", email);

        Long totalQuizzes = quizAttemptRepository.countByUserId(userId);
        Double averageAccuracy = quizAttemptRepository.getAverageAccuracyByUserId(userId);

        if (averageAccuracy == null) {
            averageAccuracy = 0.0;
        }

        List<Object[]> performanceByLevel = quizAttemptRepository.countByPerformanceLevelByUserId(userId);
        Map<String, Long> performanceMap = new HashMap<>();
        for (Object[] row : performanceByLevel) {
            performanceMap.put(((PerformanceLevel) row[0]).name(), (Long) row[1]);
        }

        Difficulty recommendedDifficulty = calculateRecommendedDifficulty(averageAccuracy);

        List<QuizAttempt> attempts = quizAttemptRepository.findByUserIdOrderByCompletedAtDesc(userId);

        Map<Long, List<QuizAttempt>> attemptsBySubject = attempts.stream()
                .collect(Collectors.groupingBy(a -> a.getQuiz().getSubject().getId()));

        List<SubjectPerformanceDTO> subjectPerformances = new ArrayList<>();
        for (Map.Entry<Long, List<QuizAttempt>> entry : attemptsBySubject.entrySet()) {
            Subject subject = entry.getValue().get(0).getQuiz().getSubject();
            double avgAccuracy = entry.getValue().stream()
                    .mapToDouble(QuizAttempt::getAccuracyPercentage)
                    .average()
                    .orElse(0.0);

            subjectPerformances.add(SubjectPerformanceDTO.builder()
                    .subjectId(subject.getId())
                    .subjectName(subject.getName())
                    .averageAccuracy(avgAccuracy)
                    .attemptCount((long) entry.getValue().size())
                    .build());
        }

        List<SubjectPerformanceDTO> weakSubjects = subjectPerformances.stream()
                .filter(s -> s.getAverageAccuracy() < 50.0)
                .sorted(Comparator.comparingDouble(SubjectPerformanceDTO::getAverageAccuracy))
                .limit(5)
                .collect(Collectors.toList());

        List<SubjectPerformanceDTO> strongSubjects = subjectPerformances.stream()
                .filter(s -> s.getAverageAccuracy() >= 70.0)
                .sorted(Comparator.comparingDouble(SubjectPerformanceDTO::getAverageAccuracy).reversed())
                .limit(5)
                .collect(Collectors.toList());

        return PerformanceSummaryDTO.builder()
                .totalQuizzesAttempted(totalQuizzes)
                .averageAccuracy(averageAccuracy)
                .recommendedDifficulty(recommendedDifficulty)
                .weakSubjects(weakSubjects)
                .strongSubjects(strongSubjects)
                .performanceByDifficulty(performanceMap)
                .build();
    }

    private QuizResponseDTO mapToQuizResponse(Quiz quiz) {
        List<QuestionDTO> questionDTOs = quiz.getQuestions().stream()
                .map(q -> QuestionDTO.builder()
                        .id(q.getId())
                        .questionText(q.getQuestionText())
                        .type(q.getType())
                        .options(deserializeOptions(q.getOptions()))
                        .difficulty(q.getDifficulty())
                        .marks(q.getMarks())
                        .build())
                .collect(Collectors.toList());

        return QuizResponseDTO.builder()
                .id(quiz.getId())
                .title(quiz.getTitle())
                .difficulty(quiz.getDifficulty())
                .totalMarks(quiz.getTotalMarks())
                .timeLimitMinutes(quiz.getTimeLimitMinutes())
                .timeLimitSeconds(quiz.getTimeLimitSeconds())
                .subjectId(quiz.getSubject().getId())
                .subjectName(quiz.getSubject().getName())
                .createdAt(quiz.getCreatedAt())
                .questions(questionDTOs)
                .build();
    }

    private String serializeOptions(List<String> options) {
        if (options == null || options.isEmpty()) {
            return "[]";
        }
        try {
            return objectMapper.writeValueAsString(options);
        } catch (JsonProcessingException e) {
            return "[]";
        }
    }

    private List<String> deserializeOptions(String optionsJson) {
        if (optionsJson == null || optionsJson.isEmpty()) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(optionsJson, new TypeReference<List<String>>() {
            });
        } catch (JsonProcessingException e) {
            return Collections.emptyList();
        }
    }

    private PerformanceLevel calculatePerformanceLevel(double accuracyPercentage) {
        if (accuracyPercentage < 40) {
            return PerformanceLevel.WEAK;
        } else if (accuracyPercentage <= 75) {
            return PerformanceLevel.AVERAGE;
        } else {
            return PerformanceLevel.STRONG;
        }
    }

    private Difficulty calculateSuggestedDifficulty(PerformanceLevel level, Difficulty currentDifficulty) {
        return switch (level) {
            case WEAK -> Difficulty.EASY;
            case AVERAGE -> currentDifficulty;
            case STRONG -> Difficulty.HARD;
        };
    }

    private Difficulty calculateRecommendedDifficulty(double averageAccuracy) {
        if (averageAccuracy < 40) {
            return Difficulty.EASY;
        } else if (averageAccuracy <= 75) {
            return Difficulty.MEDIUM;
        } else {
            return Difficulty.HARD;
        }
    }

    private String normalizeAnswer(String answer) {
        if (answer == null) {
            return "";
        }
        return answer.trim().toLowerCase();
    }

    private boolean checkAnswer(String userAnswer, String correctAnswer) {
        if (userAnswer == null || correctAnswer == null) {
            return false;
        }

        String normalizedUser = userAnswer.trim();
        String normalizedCorrect = correctAnswer.trim();

        logger.debug("Normalized User: '{}', Correct: '{}'", normalizedUser, normalizedCorrect);

        // Direct match (case insensitive)
        if (normalizedUser.equalsIgnoreCase(normalizedCorrect)) {
            logger.debug("Direct match found");
            return true;
        }

        // For True/False questions - normalize and compare
        String tfUser = normalizeTrueFalse(normalizedUser);
        String tfCorrect = normalizeTrueFalse(normalizedCorrect);
        if (tfUser != null && tfUser.equalsIgnoreCase(tfCorrect)) {
            logger.debug("True/False match found");
            return true;
        }

        // Extract just the letter (A, B, C, D) from answers like "A) Option 1" or "A"
        String userLetter = extractLetter(normalizedUser);
        String correctLetter = extractLetter(normalizedCorrect);

        logger.debug("Extracted letters - User: '{}', Correct: '{}'", userLetter, correctLetter);

        if (userLetter != null && userLetter.equalsIgnoreCase(correctLetter)) {
            logger.debug("Letter match found");
            return true;
        }

        // Check if user answer contains the correct answer or vice versa
        if (normalizedUser.toLowerCase().contains(normalizedCorrect.toLowerCase()) ||
                normalizedCorrect.toLowerCase().contains(normalizedUser.toLowerCase())) {
            logger.debug("Contains match found");
            return true;
        }

        logger.debug("No match found");
        return false;
    }

    private String normalizeTrueFalse(String answer) {
        String lower = answer.toLowerCase().trim();
        if (lower.equals("true") || lower.equals("t") || lower.equals("yes") || lower.equals("y")) {
            return "TRUE";
        }
        if (lower.equals("false") || lower.equals("f") || lower.equals("no") || lower.equals("n")) {
            return "FALSE";
        }
        return null;
    }

    private String extractLetter(String answer) {
        if (answer == null || answer.isEmpty()) {
            return null;
        }
        String trimmed = answer.trim();
        // Match patterns like "A", "A)", "A)", "A.", "A "
        if (trimmed.length() > 0) {
            char first = trimmed.charAt(0);
            if (Character.isLetter(first)) {
                return String.valueOf(first).toUpperCase();
            }
        }
        return null;
    }

    private int calculateTimeLimitSeconds(Difficulty difficulty, int numberOfQuestions) {
        int secondsPerQuestion = switch (difficulty) {
            case EASY -> 20;
            case MEDIUM -> 45;
            case HARD -> 60;
        };
        return secondsPerQuestion * numberOfQuestions;
    }
}
