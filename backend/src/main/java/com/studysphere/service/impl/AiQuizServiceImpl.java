package com.studysphere.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.dto.QuestionDTO;
import com.studysphere.entity.Difficulty;
import com.studysphere.entity.QuestionType;
import com.studysphere.service.AiQuizService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Recover;
import org.springframework.retry.annotation.Retryable;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class AiQuizServiceImpl implements AiQuizService {

    private static final Logger logger = LoggerFactory.getLogger(AiQuizServiceImpl.class);

    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    @Value("${groq.quiz-api-key:${groq.api-key}}")
    private String groqApiKey;

    @Value("${groq.quiz-model:llama-3.3-70b-versatile}")
    private String modelName;

    @Value("${groq.quiz-timeout:45000}")
    private int timeoutMs;

    @Value("${groq.quiz-max-retries:2}")
    private int maxRetries;

    public AiQuizServiceImpl(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(30000);
        factory.setReadTimeout(45000);

        this.restClient = RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    @Override
    @Retryable(retryFor = {
            HttpClientErrorException.TooManyRequests.class }, maxAttempts = 3, backoff = @Backoff(delay = 60000))
    public List<QuestionDTO> generateQuestions(String subjectName, List<String> topicNames,
            String difficulty, int numberOfQuestions, List<String> existingQuestions) {
        logger.info("Generating {} questions for subject: {}, topics: {}, difficulty: {}",
                numberOfQuestions, subjectName, topicNames, difficulty);

        String prompt = buildQuizPrompt(subjectName, topicNames, difficulty, numberOfQuestions, existingQuestions);

        String aiResponse = callGroqApi(prompt);

        List<QuestionDTO> questions = parseQuestionsFromResponse(aiResponse, numberOfQuestions);

        validateQuestions(questions, numberOfQuestions);

        if (questions.size() < numberOfQuestions) {
            logger.warn("AI returned fewer questions than expected: {} < {}", questions.size(), numberOfQuestions);
            int needed = numberOfQuestions - questions.size();
            List<String> currentlyExisting = new ArrayList<>(
                    existingQuestions != null ? existingQuestions : Collections.emptyList());
            questions.forEach(q -> currentlyExisting.add(q.getQuestionText()));

            String additionalPrompt = buildQuizPrompt(subjectName, topicNames, difficulty, needed, currentlyExisting);
            String additionalResponse = callGroqApi(additionalPrompt);
            List<QuestionDTO> additionalQuestions = parseQuestionsFromResponse(additionalResponse, needed);
            questions.addAll(additionalQuestions);
            logger.info("After regeneration: {} questions", questions.size());
        }

        logger.info("Successfully generated {} questions", questions.size());
        return questions;
    }

    @Recover
    public List<QuestionDTO> recover(HttpClientErrorException e, String subjectName, List<String> topicNames,
            String difficulty, int numberOfQuestions, List<String> existingQuestions) {
        logger.error("All retry attempts failed for quiz generation: {}", e.getMessage());
        throw new RuntimeException(
                "Quiz generation is currently unavailable due to AI rate limits. Please try again in 3 minutes.");
    }

    private String buildQuizPrompt(String subjectName, List<String> topicNames,
            String difficulty, int numberOfQuestions, List<String> existingQuestions) {
        String topicsStr = String.join(", ", topicNames);

        StringBuilder exclusionText = new StringBuilder();
        if (existingQuestions != null && !existingQuestions.isEmpty()) {
            exclusionText.append("\nCRITICAL: DO NOT repeat any of these existing questions:\n");
            for (String q : existingQuestions) {
                exclusionText.append("- ").append(q).append("\n");
            }
        }

        return String.format("""
                You are an expert quiz generator for educational purposes.

                Generate exactly %d multiple choice questions for the following:
                - Subject: %s
                - Topics: %s
                - Difficulty: %s

                %s

                CRITICAL REQUIREMENTS:
                1. Return ONLY valid JSON array, no markdown, no explanation
                2. Each question must have exactly 4 options (A, B, C, D)
                3. Mark the correct answer with "correctAnswer" field
                4. Use this exact JSON structure:

                [
                  {
                    "questionText": "Question text here?",
                    "type": "MCQ",
                    "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
                    "correctAnswer": "A",
                    "difficulty": "%s",
                    "marks": %s
                  }
                ]

                Difficulty marks:
                - EASY: 1.0 marks
                - MEDIUM: 1.5 marks
                - HARD: 2.0 marks

                Generate exactly %d questions now. Start with [ and end with ]. No other text.
                """,
                numberOfQuestions,
                subjectName,
                topicsStr,
                difficulty,
                exclusionText.toString(),
                difficulty,
                getMarksForDifficulty(difficulty),
                numberOfQuestions);
    }

    private double getMarksForDifficulty(String difficulty) {
        try {
            Difficulty diff = Difficulty.valueOf(difficulty.toUpperCase());
            return switch (diff) {
                case EASY -> 1.0;
                case MEDIUM -> 1.5;
                case HARD -> 2.0;
            };
        } catch (Exception e) {
            return 1.0;
        }
    }

    private String callGroqApi(String prompt) {
        logger.debug("Calling Groq API for quiz generation");

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", modelName);
        requestBody.put("messages", new Object[] {
                Map.of("role", "user", "content", prompt)
        });
        requestBody.put("temperature", 0.3);
        requestBody.put("top_p", 0.9);
        requestBody.put("max_tokens", 4000);
        requestBody.put("response_format", Map.of("type", "json_object"));

        String response = restClient.post()
                .uri("https://api.groq.com/openai/v1/chat/completions")
                .header("Authorization", "Bearer " + groqApiKey)
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .body(requestBody)
                .retrieve()
                .body(String.class);

        JsonNode jsonNode;
        try {
            jsonNode = objectMapper.readTree(response);
        } catch (JsonProcessingException e) {
            logger.error("Failed to parse API response: {}", e.getMessage());
            throw new RuntimeException("Failed to parse AI API response: " + e.getMessage());
        }
        String content = jsonNode.path("choices").get(0).path("message").path("content").asText();

        logger.debug("Received response from Groq API: {} chars", content.length());
        return content;
    }

    private List<QuestionDTO> parseQuestionsFromResponse(String response, int expectedCount) {
        try {
            String jsonContent = extractJsonArray(response);

            List<Map<String, Object>> rawQuestions = objectMapper.readValue(
                    jsonContent,
                    new TypeReference<List<Map<String, Object>>>() {
                    });

            List<QuestionDTO> questions = new ArrayList<>();
            for (Map<String, Object> raw : rawQuestions) {
                try {
                    QuestionDTO question = parseQuestion(raw);
                    questions.add(question);
                } catch (Exception e) {
                    logger.warn("Failed to parse question: {}", e.getMessage());
                }
            }

            if (questions.isEmpty()) {
                throw new RuntimeException("No valid questions could be parsed from AI response");
            }

            return questions;

        } catch (JsonProcessingException e) {
            logger.error("Failed to parse JSON from AI response: {}", e.getMessage());
            throw new RuntimeException("Failed to parse AI response: " + e.getMessage());
        }
    }

    private String extractJsonArray(String response) {
        String trimmed = response.trim();

        int startIdx = trimmed.indexOf('[');
        int endIdx = trimmed.lastIndexOf(']');

        if (startIdx == -1 || endIdx == -1) {
            logger.warn("No JSON array found in response, attempting cleanup");
            return cleanupResponse(trimmed);
        }

        return trimmed.substring(startIdx, endIdx + 1);
    }

    private String cleanupResponse(String response) {
        StringBuilder sb = new StringBuilder();
        boolean inArray = false;

        for (char c : response.toCharArray()) {
            if (c == '[') {
                inArray = true;
                sb.append(c);
            } else if (c == ']') {
                inArray = true;
                sb.append(c);
            } else if (inArray) {
                sb.append(c);
            }
        }

        return sb.toString();
    }

    private QuestionDTO parseQuestion(Map<String, Object> raw) {
        String questionText = getStringValue(raw, "questionText");
        if (questionText == null || questionText.isBlank()) {
            throw new IllegalArgumentException("Question text is required");
        }

        String typeStr = getStringValue(raw, "type");
        QuestionType type = parseQuestionType(typeStr);

        List<String> options = parseOptions(raw.get("options"));

        String correctAnswer = getStringValue(raw, "correctAnswer");
        if (correctAnswer == null || correctAnswer.isBlank()) {
            throw new IllegalArgumentException("Correct answer is required");
        }

        String difficultyStr = getStringValue(raw, "difficulty");
        Difficulty difficulty = parseDifficulty(difficultyStr);

        double marks = getDoubleValue(raw, "marks", getMarksForDifficulty(difficultyStr));

        return QuestionDTO.builder()
                .questionText(questionText)
                .type(type)
                .options(options)
                .correctAnswer(correctAnswer)
                .difficulty(difficulty)
                .marks(marks)
                .build();
    }

    private String getStringValue(Map<String, Object> map, String key) {
        Object value = map.get(key);
        return value != null ? value.toString().trim() : null;
    }

    private double getDoubleValue(Map<String, Object> map, String key, double defaultValue) {
        Object value = map.get(key);
        if (value == null) {
            return defaultValue;
        }
        try {
            if (value instanceof Number) {
                return ((Number) value).doubleValue();
            }
            return Double.parseDouble(value.toString());
        } catch (NumberFormatException e) {
            return defaultValue;
        }
    }

    @SuppressWarnings("unchecked")
    private List<String> parseOptions(Object optionsObj) {
        if (optionsObj == null) {
            return Collections.emptyList();
        }

        if (optionsObj instanceof List) {
            List<?> opts = (List<?>) optionsObj;
            return opts.stream()
                    .map(Object::toString)
                    .collect(Collectors.toList());
        }

        if (optionsObj instanceof String) {
            try {
                return objectMapper.readValue(
                        optionsObj.toString(),
                        new TypeReference<List<String>>() {
                        });
            } catch (JsonProcessingException e) {
                return Collections.emptyList();
            }
        }

        return Collections.emptyList();
    }

    private QuestionType parseQuestionType(String typeStr) {
        if (typeStr == null) {
            return QuestionType.MCQ;
        }
        try {
            return QuestionType.valueOf(typeStr.toUpperCase().replace(" ", "_"));
        } catch (Exception e) {
            return QuestionType.MCQ;
        }
    }

    private Difficulty parseDifficulty(String difficultyStr) {
        if (difficultyStr == null) {
            return Difficulty.MEDIUM;
        }
        try {
            return Difficulty.valueOf(difficultyStr.toUpperCase());
        } catch (Exception e) {
            return Difficulty.MEDIUM;
        }
    }

    private void validateQuestions(List<QuestionDTO> questions, int expectedCount) {
        if (questions == null || questions.isEmpty()) {
            throw new RuntimeException("No questions generated");
        }

        for (int i = 0; i < questions.size(); i++) {
            QuestionDTO q = questions.get(i);

            if (q.getQuestionText() == null || q.getQuestionText().isBlank()) {
                throw new RuntimeException("Question " + (i + 1) + " has no question text");
            }

            if (q.getType() == QuestionType.MCQ && (q.getOptions() == null || q.getOptions().size() != 4)) {
                logger.warn("Question {} expects 4 options for MCQ, found: {}",
                        i + 1, q.getOptions() != null ? q.getOptions().size() : 0);
            }

            if (q.getCorrectAnswer() == null || q.getCorrectAnswer().isBlank()) {
                throw new RuntimeException("Question " + (i + 1) + " has no correct answer");
            }

            if (q.getMarks() == null || q.getMarks() <= 0) {
                q.setMarks(1.0);
            }
        }

        logger.info("Validated {} questions (expected {})", questions.size(), expectedCount);
    }
}
