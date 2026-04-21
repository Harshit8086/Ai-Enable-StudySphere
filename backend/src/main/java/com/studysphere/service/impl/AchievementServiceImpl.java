package com.studysphere.service.impl;

import com.studysphere.entity.Achievement;
import com.studysphere.entity.User;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.AchievementRepository;
import com.studysphere.repository.StudySessionRepository;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.AchievementService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class AchievementServiceImpl implements AchievementService {

    private final AchievementRepository achievementRepository;
    private final UserRepository userRepository;
    private final StudySessionRepository studySessionRepository;

    public AchievementServiceImpl(AchievementRepository achievementRepository, 
                                  UserRepository userRepository,
                                  StudySessionRepository studySessionRepository) {
        this.achievementRepository = achievementRepository;
        this.userRepository = userRepository;
        this.studySessionRepository = studySessionRepository;
    }

    @Override
    @Transactional
    public void checkAndUnlockAchievements(User user) {
        checkAchievement(user, "First Step", "Complete your first study session", 50, true);
        checkAchievement(user, "Ambitious Learner", "Reach Level 5", 200, user.getLevel() >= 5);
        checkAchievement(user, "Consistent Scholar", "Maintain a 7-day study streak", 500, user.getStreakCount() >= 7);
    }

    private void checkAchievement(User user, String title, String description, Integer xpReward, boolean criteriaMet) {
        if (criteriaMet && !achievementRepository.existsByTitleAndUser(title, user)) {
            Achievement achievement = Achievement.builder()
                    .title(title)
                    .description(description)
                    .xpReward(xpReward)
                    .user(user)
                    .build();

            achievementRepository.save(achievement);
            user.setXpPoints(user.getXpPoints() + xpReward);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getUserAchievements(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<Achievement> achievements = achievementRepository.findByUser(user);

        Map<String, Object> result = new HashMap<>();
        result.put("achievements", achievements.stream().map(a -> {
            Map<String, Object> ach = new HashMap<>();
            ach.put("id", a.getId());
            ach.put("title", a.getTitle());
            ach.put("description", a.getDescription());
            ach.put("xpReward", a.getXpReward());
            return ach;
        }).collect(Collectors.toList()));

        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getUserStats(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        int xp = user.getXpPoints() != null ? user.getXpPoints() : 0;
        int level = user.getLevel() != null ? user.getLevel() : 1;
        int streak = user.getStreakCount() != null ? user.getStreakCount() : 0;

        int xpForCurrentLevel = (int) Math.pow((level - 1) * 10, 2);
        int xpForNextLevel = (int) Math.pow(level * 10, 2);
        int xpToNextLevel = xpForNextLevel - xpForCurrentLevel;
        int xpProgress = xp - xpForCurrentLevel;

        Double totalMinutes = studySessionRepository.sumDurationMinutesByUser(user);
        double totalHours = totalMinutes != null ? totalMinutes / 60.0 : 0.0;

        List<Achievement> achievements = achievementRepository.findByUser(user);
        int earnedAchievements = achievements.size();

        Map<String, Object> stats = new HashMap<>();
        stats.put("xpPoints", xp);
        stats.put("level", level);
        stats.put("streakCount", streak);
        stats.put("xpProgress", xpProgress);
        stats.put("xpToNextLevel", xpToNextLevel);
        stats.put("totalStudyHours", totalHours);
        stats.put("earnedAchievements", earnedAchievements);

        return stats;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getAchievementDefinitions() {
        List<Map<String, Object>> definitions = new ArrayList<>();

        definitions.add(createDefinition("first_step", "First Step", "Complete your first study session", 50, "🚀"));
        definitions.add(createDefinition("ambitious_learner", "Ambitious Learner", "Reach Level 5", 200, "📚"));
        definitions.add(createDefinition("consistent_scholar", "Consistent Scholar", "Maintain a 7-day study streak", 500, "🔥"));
        definitions.add(createDefinition("centurion", "Centurion", "Study for 100 hours total", 1000, "💯"));
        definitions.add(createDefinition("night_owl", "Night Owl", "Study past midnight", 100, "🦉"));
        definitions.add(createDefinition("speed_learner", "Speed Learner", "Complete 5 topics in one day", 300, "⚡"));

        return definitions;
    }

    private Map<String, Object> createDefinition(String id, String title, String description, Integer xpReward, String icon) {
        Map<String, Object> def = new HashMap<>();
        def.put("id", id);
        def.put("title", title);
        def.put("description", description);
        def.put("xpReward", xpReward);
        def.put("icon", icon);
        return def;
    }
}
