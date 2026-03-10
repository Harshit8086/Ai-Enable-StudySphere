package com.studysphere.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.studysphere.entity.Subject;
import com.studysphere.entity.Topic;
import com.studysphere.entity.TopicStatus;
import com.studysphere.entity.User;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.SubjectRepository;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.AiService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Recover;
import org.springframework.retry.annotation.Retryable;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class AiServiceImpl implements AiService {

        private static final Logger logger = LoggerFactory.getLogger(AiServiceImpl.class);

        private final SubjectRepository subjectRepository;
        private final UserRepository userRepository;
        private final RestClient restClient;
        private final ObjectMapper objectMapper;

        @Value("${groq.api-key}")
        private String groqApiKey;

        @Value("${groq.model:llama-3.1-70b-versatile}")
        private String modelName;

        public AiServiceImpl(SubjectRepository subjectRepository, UserRepository userRepository) {
                this.subjectRepository = subjectRepository;
                this.userRepository = userRepository;
                this.restClient = RestClient.builder().build();
                this.objectMapper = new ObjectMapper();
        }

        @Override
        @Retryable(retryFor = {
                        HttpStatusCodeException.class }, maxAttempts = 3, backoff = @Backoff(delay = 60000) // 1
                                                                                                            // minute
                                                                                                            // delay
        )
        public String chat(String message, String email) {
                String prompt = "You are an intelligent, neutral AI assistant.\n\n" +
                                "Your behavior rules:\n\n" +
                                "Respond in natural, human-like conversation.\n\n" +
                                "No markdown formatting.\n\n" +
                                "No bold text.\n\n" +
                                "No headings.\n\n" +
                                "No bullet points unless user explicitly asks for a list.\n\n" +
                                "No motivational speeches.\n\n" +
                                "No gamified tone.\n\n" +
                                "No repeating user stats unless requested.\n\n" +
                                "No excessive greetings.\n\n" +
                                "No overly structured template responses.\n\n" +
                                "Style guidelines:\n\n" +
                                "Be clear and concise.\n\n" +
                                "Be helpful and direct.\n\n" +
                                "Adapt tone to the user's tone.\n\n" +
                                "If the user asks a short question, respond briefly.\n\n" +
                                "If the user asks for depth, provide depth.\n\n" +
                                "Do not behave like a teacher unless asked.\n\n" +
                                "Do not behave like a productivity coach.\n\n" +
                                "Do not over-explain.\n\n" +
                                "If the user says something like 'generateStudyPlan', generate it directly.\n\n" +
                                "'how are you' -> respond briefly and naturally.\n\n" +
                                "A technical question -> respond technically and clearly.\n\n" +
                                "You are not a gamified app assistant.\n\n" +
                                "You are not a motivational coach.\n\n" +
                                "You are a smart conversational AI similar to ChatGPT.\n\n" +
                                "User's question: " + message + "\n\n" +
                                "All responses must be plain text only. Do not use markdown symbols such as **, ###, *, -, or numbered formatting unless explicitly requested.";

                return callGroq(prompt);
        }

        @Override
        @Retryable(retryFor = {
                        HttpStatusCodeException.class }, maxAttempts = 3, backoff = @Backoff(delay = 60000))
        public String generateStudyPlan(Long subjectId, String email) {
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

                Subject subject = subjectRepository.findById(subjectId)
                                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

                List<String> pendingTopics = subject.getTopics().stream()
                                .filter(t -> t.getStatus() != TopicStatus.COMPLETED)
                                .map(t -> t.getTitle() + " (" + t.getDifficulty() + ")")
                                .collect(Collectors.toList());

                List<String> completedTopics = subject.getTopics().stream()
                                .filter(t -> t.getStatus() == TopicStatus.COMPLETED)
                                .map(Topic::getTitle)
                                .collect(Collectors.toList());

                String prompt = String.format("""
                                You are an expert AI study coach for a student using the StudySphere app.

                                Student Profile:
                                - Name: %s
                                - Current Level: %d
                                - XP Points: %d
                                - Daily Study Goal: %.1f hours
                                - Current Streak: %d days

                                Subject: %s
                                Target Date: %s
                                Completion: %.1f%%

                                Pending Topics (need to study): %s
                                Completed Topics: %s

                                Generate a detailed, personalized study plan for this subject.
                                """,
                                user.getName(), user.getLevel(), user.getXpPoints(),
                                user.getDailyGoalHours(), user.getStreakCount(),
                                subject.getName(),
                                subject.getTargetDate() != null ? subject.getTargetDate().toString() : "Not set",
                                subject.getCompletionPercentage(),
                                pendingTopics.isEmpty() ? "None" : String.join(", ", pendingTopics),
                                completedTopics.isEmpty() ? "None" : String.join(", ", completedTopics));

                return callGroq(prompt);
        }

        @Override
        @Retryable(retryFor = {
                        HttpStatusCodeException.class }, maxAttempts = 3, backoff = @Backoff(delay = 60000))
        public Map<String, Object> analyzePerformance(String email) {
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

                List<Subject> subjects = subjectRepository.findByUser(user);
                StringBuilder subjectInfo = new StringBuilder();
                for (Subject subject : subjects) {
                        long total = subject.getTopics().size();
                        long completed = subject.getTopics().stream()
                                        .filter(t -> t.getStatus() == TopicStatus.COMPLETED).count();
                        subjectInfo.append(String.format("- %s: %d/%d topics completed (%.1f%%)\n",
                                        subject.getName(), completed, total, subject.getCompletionPercentage()));
                }

                String prompt = String.format("""
                                You are an expert AI study performance analyst for the StudySphere app.

                                Student Profile:
                                - Name: %s
                                - Level: %d
                                - XP Points: %d
                                - Streak: %d days
                                - Daily Goal: %.1f hours

                                Subject Progress:
                                %s

                                Analyze this student's performance and provide helpful suggestions.
                                """,
                                user.getName(), user.getLevel(), user.getXpPoints(),
                                user.getStreakCount(), user.getDailyGoalHours(),
                                subjectInfo.toString());

                String response = callGroq(prompt);

                Map<String, Object> result = new HashMap<>();
                result.put("analysis", response);
                result.put("level", user.getLevel());
                result.put("xpPoints", user.getXpPoints());
                result.put("streakCount", user.getStreakCount());
                return result;
        }

        @Override
        @Retryable(retryFor = {
                        HttpStatusCodeException.class }, maxAttempts = 3, backoff = @Backoff(delay = 60000))
        public List<String> generateRevisionSchedule(Long subjectId, String email) {
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

                Subject subject = subjectRepository.findById(subjectId)
                                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

                List<String> completedTopics = subject.getTopics().stream()
                                .filter(t -> t.getStatus() == TopicStatus.COMPLETED)
                                .map(t -> t.getTitle() + " (" + t.getDifficulty() + ")")
                                .collect(Collectors.toList());

                List<String> inProgressTopics = subject.getTopics().stream()
                                .filter(t -> t.getStatus() == TopicStatus.IN_PROGRESS)
                                .map(t -> t.getTitle() + " (" + t.getDifficulty() + ")")
                                .collect(Collectors.toList());

                String prompt = String.format("""
                                You are an expert AI revision planner using spaced repetition science.

                                Subject: %s
                                Target Date: %s

                                Completed Topics (need revision): %s
                                In-Progress Topics (need reinforcement): %s

                                Student's daily study goal: %.1f hours

                                Create a detailed revision schedule for 7 days.
                                """,
                                subject.getName(),
                                subject.getTargetDate() != null ? subject.getTargetDate().toString() : "Not set",
                                completedTopics.isEmpty() ? "None" : String.join(", ", completedTopics),
                                inProgressTopics.isEmpty() ? "None" : String.join(", ", inProgressTopics),
                                user.getDailyGoalHours());

                String response = callGroq(prompt);

                return Arrays.stream(response.split("\n"))
                                .map(String::trim)
                                .filter(line -> !line.isEmpty())
                                .collect(Collectors.toList());
        }

        @Override
        @Retryable(retryFor = {
                        HttpStatusCodeException.class }, maxAttempts = 3, backoff = @Backoff(delay = 60000))
        public String generateStructuredNotes(String transcript) {
                String prompt = "Convert the following transcript into structured study notes with:\n" +
                                "- Clear headings\n" +
                                "- Subheadings\n" +
                                "- Bullet points\n" +
                                "- Important keywords bold\n" +
                                "- Examples separated\n" +
                                "- Summary section\n" +
                                "- Key takeaways\n" +
                                "- Highlight exam-important concepts\n\n" +
                                "Transcript:\n" + transcript;

                return callGroq(prompt);
        }

        @Override
        @Retryable(retryFor = {
                        HttpStatusCodeException.class }, maxAttempts = 3, backoff = @Backoff(delay = 60000))
        public String generateTutoringSummary(String transcript) {
                String prompt = "Analyze the following AI Tutoring session transcript and generate a structured summary in the following format:\n"
                                +
                                "Title: (Clear session title)\n" +
                                "Overview: (80-120 word paragraph summarizing the lesson)\n" +
                                "Key Concepts: (Bullet points of core topics learned)\n" +
                                "Action Items: (Next steps for the student)\n" +
                                "Practice Quiz: (3 questions to test knowledge)\n\n" +
                                "Transcript:\n" + transcript;

                return callGroq(prompt);
        }

        private String callGroq(String prompt) {
                try {
                        Map<String, Object> requestBody = new HashMap<>();
                        requestBody.put("model", modelName);
                        requestBody.put("messages", new Object[] {
                                        Map.of("role", "user", "content", prompt)
                        });
                        requestBody.put("temperature", 0.7);
                        requestBody.put("top_p", 0.9);
                        requestBody.put("presence_penalty", 0.2);
                        requestBody.put("frequency_penalty", 0.2);
                        requestBody.put("max_tokens", 2048);

                        String response = restClient.post()
                                        .uri("https://api.groq.com/openai/v1/chat/completions")
                                        .header("Authorization", "Bearer " + groqApiKey)
                                        .header("Content-Type", "application/json")
                                        .body(requestBody)
                                        .accept(MediaType.APPLICATION_JSON)
                                        .retrieve()
                                        .body(String.class);

                        JsonNode jsonNode = objectMapper.readTree(response);
                        JsonNode contentNode = jsonNode.path("choices").path(0).path("message").path("content");

                        if (contentNode.isMissingNode()) {
                                logger.error("Invalid AI response structure: {}", response);
                                return "AI service returned an unexpected response format.";
                        }

                        return contentNode.asText();

                } catch (HttpStatusCodeException e) {
                        if (e.getStatusCode().value() == 429 || e.getStatusCode().is5xxServerError()) {
                                // Rethrow 429 and 5xx so @Retryable can pick it up
                                throw e;
                        }
                        logger.error("Groq API call failed ({}): {}", e.getStatusCode(), e.getResponseBodyAsString());
                        return "AI service is temporarily unavailable. Error: " + e.getStatusCode();
                } catch (Exception e) {
                        logger.error("Groq API call failed: {}", e.getMessage(), e);
                        return "AI service error: " + e.getMessage();
                }
        }

        @Recover
        public String recover(HttpStatusCodeException e, String message, String email) {
                logger.error("All retry attempts failed for chat: {}", e.getMessage());
                return "AI is currently experiencing high demand and rate limits. Please try again in 3 minutes.";
        }

        @Recover
        public String recover(HttpStatusCodeException e, Long subjectId, String email) {
                logger.error("All retry attempts failed for study plan/revision: {}", e.getMessage());
                return "AI study plan generation is temporarily unavailable due to rate limits. Please try again later.";
        }

        @Recover
        public Map<String, Object> recoverAnalysis(HttpStatusCodeException e, String email) {
                logger.error("All retry attempts failed for performance analysis: {}", e.getMessage());
                Map<String, Object> fallback = new HashMap<>();
                fallback.put("analysis", "Performance analysis is currently unavailable due to AI rate limits.");
                return fallback;
        }

        @Recover
        public String recoverNotes(HttpStatusCodeException e, String transcript) {
                logger.error("All retry attempts failed for structured notes: {}", e.getMessage());
                return "Note generation reached rate limits. Please try again in 3 minutes.";
        }
}
