package com.studysphere.repository;

import com.studysphere.entity.Achievement;
import com.studysphere.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AchievementRepository extends JpaRepository<Achievement, Long> {
    List<Achievement> findByUser(User user);

    boolean existsByTitleAndUser(String title, User user);
}
