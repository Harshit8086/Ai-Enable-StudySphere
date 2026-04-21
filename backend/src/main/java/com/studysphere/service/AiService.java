package com.studysphere.service;

import java.util.List;
import java.util.Map;

public interface AiService {
    String chat(String message, String email);

    String generateStudyPlan(Long subjectId, String email);

    Map<String, Object> analyzePerformance(String email);

    List<String> generateRevisionSchedule(Long subjectId, String email);

    String generateStructuredNotes(String transcript);

    String generateTutoringSummary(String transcript);
}
