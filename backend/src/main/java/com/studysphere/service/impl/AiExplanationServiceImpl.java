package com.studysphere.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.dto.QuestionExplanationDTO;
import com.studysphere.dto.Quiz3DReviewDataDTO;
import com.studysphere.entity.*;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.*;
import com.studysphere.service.AiExplanationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AiExplanationServiceImpl implements AiExplanationService {

    private static final Logger logger = LoggerFactory.getLogger(AiExplanationServiceImpl.class);

    private final QuestionExplanationRepository explanationRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final QuestionRepository questionRepository;
    private final UserAnswerRepository userAnswerRepository;
    private final UserRepository userRepository;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    @Value("${groq.api-key}")
    private String groqApiKey;

    @Value("${groq.model:llama-3.1-70b-versatile}")
    private String modelName;

    public AiExplanationServiceImpl(QuestionExplanationRepository explanationRepository,
                                   QuizAttemptRepository quizAttemptRepository,
                                   QuestionRepository questionRepository,
                                   UserAnswerRepository userAnswerRepository,
                                   UserRepository userRepository) {
        this.explanationRepository = explanationRepository;
        this.quizAttemptRepository = quizAttemptRepository;
        this.questionRepository = questionRepository;
        this.userAnswerRepository = userAnswerRepository;
        this.userRepository = userRepository;
        this.restClient = RestClient.builder().build();
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public String generateExplanation(String questionText, String correctAnswer, String userAnswer) {
        logger.info("Generating AI explanation for question: {}", questionText.substring(0, Math.min(50, questionText.length())));

        String prompt = String.format("""
            Question: %s
            Correct Answer: %s
            Your Answer: %s
            
            Explain in 1 sentence why the correct answer is correct.
            """, questionText, correctAnswer, userAnswer != null ? userAnswer : "no answer");

        try {
            String response = callGroqApi(prompt);
            return response != null ? response : getFallbackExplanation(correctAnswer, userAnswer);
        } catch (Exception e) {
            logger.warn("AI explanation generation failed: {}", e.getMessage());
            return getFallbackExplanation(correctAnswer, userAnswer);
        }
    }

    @Override
    public String generateImprovementSuggestion(String questionText, String correctAnswer, String userAnswer) {
        logger.info("Generating AI improvement suggestion for question: {}", questionText.substring(0, Math.min(50, questionText.length())));

        String prompt = String.format("""
            Question: %s
            Correct Answer: %s
            Your Answer: %s
            
            Give a 1 sentence suggestion on what to study to answer this type of question correctly.
            """, questionText, correctAnswer, userAnswer != null ? userAnswer : "no answer");

        try {
            String response = callGroqApi(prompt);
            return response != null ? response : getFallbackSuggestion();
        } catch (Exception e) {
            logger.warn("AI suggestion generation failed: {}", e.getMessage());
            return getFallbackSuggestion();
        }
    }

    private String callGroqApi(String prompt) {
        logger.debug("Calling Groq API for explanation generation");

        String escapedPrompt = prompt.replace("\"", "\\\"").replace("\n", "\\n");
        
        String requestBody = String.format("""
            {
                "messages": [
                    {
                        "role": "system",
                        "content": "You are an expert tutor. Provide clear, concise explanations."
                    },
                    {
                        "role": "user",
                        "content": "%s"
                    }
                ],
                "model": "%s",
                "temperature": 0.3,
                "max_tokens": 200
            }
            """, escapedPrompt, modelName);

        try {
            String response = restClient.post()
                    .uri("https://api.groq.com/openai/v1/chat/completions")
                    .header("Authorization", "Bearer " + groqApiKey)
                    .header("Content-Type", "application/json")
                    .body(requestBody)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(response);
            String content = root.path("choices").get(0).path("message").path("content").asText();
            logger.debug("Received response from Groq API: {} chars", content.length());
            return content;
        } catch (Exception e) {
            logger.error("Groq API call failed: {}", e.getMessage());
            return null;
        }
    }

    private String getFallbackExplanation(String correctAnswer, String userAnswer) {
        return String.format(
            "The correct answer is '%s'. %s",
            correctAnswer,
            userAnswer != null ? "You answered '" + userAnswer + "'." : "You did not answer."
        );
    }

    private String getFallbackSuggestion() {
        return "Practice more questions on this topic to improve your understanding.";
    }

    @Override
    @Transactional
    public void generateExplanationsForAttempt(Long attemptId, Long userId) {
        logger.info("Generating explanations for attempt: {}, user: {}", attemptId, userId);

        QuizAttempt attempt = quizAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz attempt not found"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<UserAnswer> userAnswers = userAnswerRepository.findByQuizAttemptId(attemptId);

        for (UserAnswer ua : userAnswers) {
            if (!Boolean.TRUE.equals(ua.getIsCorrect())) {
                String explanation = generateExplanation(
                    ua.getQuestion().getQuestionText(),
                    ua.getQuestion().getCorrectAnswer(),
                    ua.getSelectedAnswer()
                );

                String suggestion = generateImprovementSuggestion(
                    ua.getQuestion().getQuestionText(),
                    ua.getQuestion().getCorrectAnswer(),
                    ua.getSelectedAnswer()
                );

                QuestionExplanation expEntity = QuestionExplanation.builder()
                        .question(ua.getQuestion())
                        .quizAttempt(attempt)
                        .user(user)
                        .explanationText(explanation)
                        .improvementSuggestion(suggestion)
                        .build();

                explanationRepository.save(expEntity);
            }
        }

        logger.info("Generated explanations for attempt: {}", attemptId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuestionExplanationDTO> getExplanationsForAttempt(Long attemptId, Long userId) {
        logger.info("Getting explanations for attempt: {}, user: {}", attemptId, userId);

        List<QuestionExplanation> explanations = explanationRepository
                .findByQuizAttemptIdAndUserId(attemptId, userId);

        return explanations.stream()
                .map(this::mapToExplanationDTO)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public Quiz3DReviewDataDTO get3DReviewData(Long attemptId, Long userId) {
        logger.info("Getting 3D review data for attempt: {}, user: {}", attemptId, userId);

        QuizAttempt attempt = quizAttemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Quiz attempt not found"));

        List<UserAnswer> userAnswers = userAnswerRepository.findByQuizAttemptId(attemptId);

        int correctCount = (int) userAnswers.stream().filter(ua -> Boolean.TRUE.equals(ua.getIsCorrect())).count();
        int wrongCount = userAnswers.size() - correctCount;

        List<Quiz3DReviewDataDTO.Question3DDataDTO> questions = new ArrayList<>();
        int positionIndex = 1;

        for (UserAnswer ua : userAnswers) {
            Question question = ua.getQuestion();
            String topicName = question.getTopic() != null ? question.getTopic().getTitle() : "General";

            Quiz3DReviewDataDTO.Question3DDataDTO qdto = Quiz3DReviewDataDTO.Question3DDataDTO.builder()
                    .questionId(question.getId())
                    .isCorrect(Boolean.TRUE.equals(ua.getIsCorrect()))
                    .difficulty(question.getDifficulty())
                    .marks(question.getMarks())
                    .topicName(topicName)
                    .positionIndex(positionIndex++)
                    .build();

            questions.add(qdto);
        }

        return Quiz3DReviewDataDTO.builder()
                .quizId(attempt.getQuiz().getId())
                .quizTitle(attempt.getQuiz().getTitle())
                .totalQuestions(userAnswers.size())
                .correctCount(correctCount)
                .wrongCount(wrongCount)
                .accuracyPercentage(attempt.getAccuracyPercentage())
                .questions(questions)
                .build();
    }

    private QuestionExplanationDTO mapToExplanationDTO(QuestionExplanation exp) {
        return QuestionExplanationDTO.builder()
                .questionId(exp.getQuestion().getId())
                .questionText(exp.getQuestion().getQuestionText())
                .userAnswer(exp.getQuizAttempt().getUserAnswers().stream()
                        .filter(ua -> ua.getQuestion().getId().equals(exp.getQuestion().getId()))
                        .findFirst()
                        .map(UserAnswer::getSelectedAnswer)
                        .orElse(""))
                .correctAnswer(exp.getQuestion().getCorrectAnswer())
                .isCorrect(exp.getQuizAttempt().getUserAnswers().stream()
                        .filter(ua -> ua.getQuestion().getId().equals(exp.getQuestion().getId()))
                        .findFirst()
                        .map(UserAnswer::getIsCorrect)
                        .orElse(false))
                .explanationText(exp.getExplanationText())
                .improvementSuggestion(exp.getImprovementSuggestion())
                .build();
    }
}
