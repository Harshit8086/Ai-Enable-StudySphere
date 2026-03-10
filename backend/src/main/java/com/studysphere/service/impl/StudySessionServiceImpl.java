package com.studysphere.service.impl;

import com.studysphere.dto.StudySessionDto;
import com.studysphere.entity.StudySession;
import com.studysphere.entity.Subject;
import com.studysphere.entity.User;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.StudySessionRepository;
import com.studysphere.repository.SubjectRepository;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.AchievementService;
import com.studysphere.service.StudySessionService;
import com.studysphere.util.EntityMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class StudySessionServiceImpl implements StudySessionService {

    private final StudySessionRepository studySessionRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final AchievementService achievementService;
    private final EntityMapper entityMapper;

    public StudySessionServiceImpl(StudySessionRepository studySessionRepository, SubjectRepository subjectRepository,
                                  UserRepository userRepository, AchievementService achievementService,
                                  EntityMapper entityMapper) {
        this.studySessionRepository = studySessionRepository;
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
        this.achievementService = achievementService;
        this.entityMapper = entityMapper;
    }

    @Override
    @Transactional
    public StudySessionDto saveStudySession(Long subjectId, Integer durationMinutes, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Subject subject = subjectRepository.findById(subjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        StudySession session = StudySession.builder()
                .durationMinutes(durationMinutes)
                .subject(subject)
                .user(user)
                .build();

        StudySession saved = studySessionRepository.save(session);

        calculateXpAndLevel(user, durationMinutes);
        updateStreak(email);
        achievementService.checkAndUnlockAchievements(user);

        return entityMapper.toDto(saved);
    }

    @Override
    public List<StudySessionDto> getAllSessions(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return entityMapper.toStudySessionDtoList(studySessionRepository.findByUser(user));
    }

    @Override
    public Map<String, Object> getWeeklyAnalytics(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        LocalDateTime weekAgo = LocalDateTime.now().minusDays(7);
        Double totalMinutes = studySessionRepository.sumDurationMinutesByUserAndStartDate(user, weekAgo);

        List<Object[]> dailyData = studySessionRepository.getDailyMinutesByUserAndStartDate(user, weekAgo);
        
        String[] dayNames = {"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"};
        Map<String, Double> dailyHoursMap = new HashMap<>();
        for (Object[] row : dailyData) {
            int dayOfWeek = ((Number) row[0]).intValue();
            Double minutes = (Double) row[1];
            dailyHoursMap.put(dayNames[dayOfWeek - 1], minutes != null ? minutes / 60.0 : 0.0);
        }

        Map<String, Object> analytics = new HashMap<>();
        analytics.put("totalHours", totalMinutes != null ? totalMinutes / 60.0 : 0.0);
        
        List<Map<String, Object>> dailyHours = new java.util.ArrayList<>();
        for (int i = 1; i <= 7; i++) {
            Map<String, Object> dayData = new HashMap<>();
            dayData.put("day", dayNames[i % 7]);
            dayData.put("hours", dailyHoursMap.getOrDefault(dayNames[i % 7], 0.0));
            dailyHours.add(dayData);
        }
        analytics.put("dailyHours", dailyHours);

        return analytics;
    }

    @Override
    public Map<String, Object> getMonthlyAnalytics(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        LocalDateTime monthAgo = LocalDateTime.now().minusDays(30);
        Double totalMinutes = studySessionRepository.sumDurationMinutesByUserAndStartDate(user, monthAgo);

        Map<String, Object> analytics = new HashMap<>();
        analytics.put("totalHours", totalMinutes != null ? totalMinutes / 60.0 : 0.0);
        
        List<Map<String, Object>> weeklyData = new java.util.ArrayList<>();
        for (int week = 1; week <= 4; week++) {
            LocalDateTime weekStart = LocalDateTime.now().minusDays((week) * 7);
            LocalDateTime weekEnd = LocalDateTime.now().minusDays((week - 1) * 7);
            Double weekMinutes = studySessionRepository.sumDurationMinutesByUserAndDateRange(user, weekStart, weekEnd);
            Map<String, Object> weekMap = new HashMap<>();
            weekMap.put("week", "W" + week);
            weekMap.put("hours", weekMinutes != null ? weekMinutes / 60.0 : 0.0);
            weeklyData.add(weekMap);
        }
        analytics.put("weeklyHours", weeklyData);

        return analytics;
    }

    @Override
    @Transactional
    public void updateStreak(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setStreakCount(user.getStreakCount() + 1);
        userRepository.save(user);
    }

    private void calculateXpAndLevel(User user, Integer minutes) {
        int xpGained = minutes;
        user.setXpPoints(user.getXpPoints() + xpGained);
        int newLevel = (int) (Math.sqrt(user.getXpPoints()) / 10) + 1;
        if (newLevel > user.getLevel()) {
            user.setLevel(newLevel);
        }
        userRepository.save(user);
    }
}
