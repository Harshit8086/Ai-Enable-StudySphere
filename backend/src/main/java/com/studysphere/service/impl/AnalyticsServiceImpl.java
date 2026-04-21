package com.studysphere.service.impl;

import com.studysphere.entity.Subject;
import com.studysphere.entity.Topic;
import com.studysphere.entity.TopicStatus;
import com.studysphere.entity.User;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.StudySessionRepository;
import com.studysphere.repository.SubjectRepository;
import com.studysphere.repository.TopicRepository;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.AnalyticsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AnalyticsServiceImpl implements AnalyticsService {

    private final StudySessionRepository studySessionRepository;
    private final UserRepository userRepository;
    private final SubjectRepository subjectRepository;
    private final TopicRepository topicRepository;

    public AnalyticsServiceImpl(StudySessionRepository studySessionRepository, UserRepository userRepository,
                              SubjectRepository subjectRepository, TopicRepository topicRepository) {
        this.studySessionRepository = studySessionRepository;
        this.userRepository = userRepository;
        this.subjectRepository = subjectRepository;
        this.topicRepository = topicRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getUserDashboard(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("xpPoints", user.getXpPoints() != null ? user.getXpPoints() : 0);
        dashboard.put("level", user.getLevel() != null ? user.getLevel() : 1);
        dashboard.put("streakCount", user.getStreakCount() != null ? user.getStreakCount() : 0);

        Double totalMinutes = studySessionRepository.sumDurationMinutesByUser(user);
        dashboard.put("totalStudyHours", totalMinutes != null ? totalMinutes / 60.0 : 0.0);

        LocalDateTime weekAgo = LocalDateTime.now().minusDays(7);
        Double weeklyMinutes = studySessionRepository.sumDurationMinutesByUserAndStartDate(user, weekAgo);
        dashboard.put("weeklyHours", weeklyMinutes != null ? weeklyMinutes / 60.0 : 0.0);

        dashboard.put("focusScore", calculateFocusScore(user));

        List<Subject> subjects = subjectRepository.findByUser(user);
        List<Map<String, Object>> subjectsData = new java.util.ArrayList<>();
        for (Subject subject : subjects) {
            Map<String, Object> subjectMap = new HashMap<>();
            subjectMap.put("id", subject.getId());
            subjectMap.put("name", subject.getName());
            subjectMap.put("color", subject.getColor());
            subjectMap.put("progress", subject.getCompletionPercentage() != null ? subject.getCompletionPercentage() : 0.0);
            
            int completedTopics = (int) subject.getTopics().stream()
                    .filter(t -> t.getStatus() == TopicStatus.COMPLETED)
                    .count();
            subjectMap.put("completedTopics", completedTopics);
            subjectMap.put("totalTopics", subject.getTopics().size());
            
            Double subjectHours = subject.getStudySessions().stream()
                    .mapToDouble(s -> s.getDurationMinutes() != null ? s.getDurationMinutes() : 0)
                    .sum() / 60.0;
            subjectMap.put("studyHours", subjectHours);
            
            subjectsData.add(subjectMap);
        }
        dashboard.put("subjects", subjectsData);

        return dashboard;
    }

    private Double calculateFocusScore(User user) {
        int xp = user.getXpPoints() != null ? user.getXpPoints() : 0;
        int streak = user.getStreakCount() != null ? user.getStreakCount() : 0;
        return (xp / 100.0) * (1 + (streak / 10.0));
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getSubjectDistribution(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<Object[]> results = studySessionRepository.getStudyDistributionByUser(user);
        Map<String, Object> distribution = new HashMap<>();
        for (Object[] result : results) {
            distribution.put((String) result[0], result[1]);
        }
        return distribution;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getWeakTopics(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<Subject> subjects = subjectRepository.findByUser(user);
        List<Topic> weakTopics = subjects.stream()
                .flatMap(subject -> subject.getTopics().stream())
                .filter(topic -> topic.getStatus() != TopicStatus.COMPLETED)
                .limit(5)
                .collect(Collectors.toList());

        Map<String, Object> result = new HashMap<>();
        result.put("weakTopics", weakTopics.stream().map(Topic::getTitle).collect(Collectors.toList()));
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getSubjectMastery(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<Subject> subjects = subjectRepository.findByUser(user);
        List<Map<String, Object>> subjectMastery = new java.util.ArrayList<>();

        for (Subject subject : subjects) {
            Map<String, Object> subjectMap = new HashMap<>();
            subjectMap.put("id", subject.getId());
            subjectMap.put("name", subject.getName());
            subjectMap.put("color", subject.getColor());

            List<Topic> topics = subject.getTopics();
            int totalTopics = topics.size();
            int completedTopics = (int) topics.stream()
                    .filter(t -> t.getStatus() == TopicStatus.COMPLETED)
                    .count();

            double mastery = totalTopics > 0 ? (double) completedTopics / totalTopics * 100 : 0;
            subjectMap.put("totalTopics", totalTopics);
            subjectMap.put("completedTopics", completedTopics);
            subjectMap.put("mastery", mastery);

            subjectMastery.add(subjectMap);
        }

        Map<String, Object> result = new HashMap<>();
        result.put("subjects", subjectMastery);
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getPerformanceSummary(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Double totalMinutes = studySessionRepository.sumDurationMinutesByUser(user);
        double totalHours = totalMinutes != null ? totalMinutes / 60.0 : 0.0;

        LocalDateTime weekAgo = LocalDateTime.now().minusDays(7);
        Double weeklyMinutes = studySessionRepository.sumDurationMinutesByUserAndStartDate(user, weekAgo);
        double weeklyHours = weeklyMinutes != null ? weeklyMinutes / 60.0 : 0.0;

        List<Subject> subjects = subjectRepository.findByUser(user);
        int totalTopics = subjects.stream().mapToInt(s -> s.getTopics().size()).sum();
        int completedTopics = subjects.stream()
                .flatMap(s -> s.getTopics().stream())
                .filter(t -> t.getStatus() == TopicStatus.COMPLETED)
                .mapToInt(t -> 1)
                .sum();

        double avgCompletion = totalTopics > 0 ? (double) completedTopics / totalTopics * 100 : 0.0;

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalStudyHours", totalHours);
        summary.put("weeklyAverageHours", weeklyHours);
        summary.put("topicsMastered", completedTopics);
        summary.put("totalTopics", totalTopics);
        summary.put("averageCompletion", avgCompletion);
        summary.put("topicsPerWeek", weeklyHours > 0 ? weeklyHours / 7 * 5 : 0.0);

        return summary;
    }
}
