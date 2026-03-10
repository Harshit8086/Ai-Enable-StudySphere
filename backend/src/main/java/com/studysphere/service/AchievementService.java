package com.studysphere.service;

import com.studysphere.entity.User;

import java.util.List;
import java.util.Map;

public interface AchievementService {
    void checkAndUnlockAchievements(User user);

    Map<String, Object> getUserAchievements(String email);

    Map<String, Object> getUserStats(String email);

    List<Map<String, Object>> getAchievementDefinitions();
}
