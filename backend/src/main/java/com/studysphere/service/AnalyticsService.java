package com.studysphere.service;

import java.util.Map;

public interface AnalyticsService {
    Map<String, Object> getUserDashboard(String email);

    Map<String, Object> getSubjectDistribution(String email);

    Map<String, Object> getWeakTopics(String email);

    Map<String, Object> getSubjectMastery(String email);

    Map<String, Object> getPerformanceSummary(String email);
}
