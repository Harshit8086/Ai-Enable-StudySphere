package com.studysphere.service;

import com.studysphere.dto.StudySessionDto;
import java.util.List;
import java.util.Map;

public interface StudySessionService {
    StudySessionDto saveStudySession(Long subjectId, Integer durationMinutes, String email);

    List<StudySessionDto> getAllSessions(String email);

    Map<String, Object> getWeeklyAnalytics(String email);

    Map<String, Object> getMonthlyAnalytics(String email);

    void updateStreak(String email);
}
