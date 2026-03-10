package com.studysphere.repository;

import com.studysphere.entity.StudySession;
import com.studysphere.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface StudySessionRepository extends JpaRepository<StudySession, Long> {
    List<StudySession> findByUser(User user);

    @Query("SELECT SUM(s.durationMinutes) FROM StudySession s WHERE s.user = :user")
    Double sumDurationMinutesByUser(@Param("user") User user);

    @Query("SELECT SUM(s.durationMinutes) FROM StudySession s WHERE s.user = :user AND s.sessionDate >= :startDate")
    Double sumDurationMinutesByUserAndStartDate(@Param("user") User user, @Param("startDate") LocalDateTime startDate);

    @Query("SELECT s.subject.name, SUM(s.durationMinutes) FROM StudySession s WHERE s.user = :user GROUP BY s.subject.name")
    List<Object[]> getStudyDistributionByUser(@Param("user") User user);

    List<StudySession> findByUserAndSessionDateAfterOrderBySessionDateDesc(User user, LocalDateTime date);

    @Query("SELECT FUNCTION('DAYOFWEEK', s.sessionDate), SUM(s.durationMinutes) FROM StudySession s WHERE s.user = :user AND s.sessionDate >= :startDate GROUP BY FUNCTION('DAYOFWEEK', s.sessionDate)")
    List<Object[]> getDailyMinutesByUserAndStartDate(@Param("user") User user, @Param("startDate") LocalDateTime startDate);

    @Query("SELECT SUM(s.durationMinutes) FROM StudySession s WHERE s.user = :user AND s.sessionDate >= :startDate AND s.sessionDate < :endDate")
    Double sumDurationMinutesByUserAndDateRange(@Param("user") User user, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
}
