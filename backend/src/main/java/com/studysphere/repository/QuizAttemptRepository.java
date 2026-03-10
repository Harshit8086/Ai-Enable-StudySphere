package com.studysphere.repository;

import com.studysphere.entity.Difficulty;
import com.studysphere.entity.QuizAttempt;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface QuizAttemptRepository extends JpaRepository<QuizAttempt, Long> {
    
    List<QuizAttempt> findByUserId(Long userId);
    
    List<QuizAttempt> findByQuizId(Long quizId);
    
    Optional<QuizAttempt> findByQuizIdAndUserId(Long quizId, Long userId);
    
    @Query("SELECT qa FROM QuizAttempt qa WHERE qa.user.id = :userId ORDER BY qa.completedAt DESC")
    List<QuizAttempt> findByUserIdOrderByCompletedAtDesc(@Param("userId") Long userId);
    
    @Query("SELECT qa FROM QuizAttempt qa JOIN qa.quiz q WHERE q.subject.id = :subjectId AND qa.user.id = :userId")
    List<QuizAttempt> findBySubjectIdAndUserId(@Param("subjectId") Long subjectId, @Param("userId") Long userId);
    
    @Query("SELECT COUNT(qa) FROM QuizAttempt qa WHERE qa.user.id = :userId")
    Long countByUserId(@Param("userId") Long userId);
    
    @Query("SELECT AVG(qa.accuracyPercentage) FROM QuizAttempt qa WHERE qa.user.id = :userId")
    Double getAverageAccuracyByUserId(@Param("userId") Long userId);
    
    @Query("SELECT qa.performanceLevel, COUNT(qa) FROM QuizAttempt qa WHERE qa.user.id = :userId GROUP BY qa.performanceLevel")
    List<Object[]> countByPerformanceLevelByUserId(@Param("userId") Long userId);
    
    @Query("SELECT qa FROM QuizAttempt qa WHERE qa.user.id = :userId")
    Page<QuizAttempt> findByUserId(@Param("userId") Long userId, Pageable pageable);
    
    @Query("SELECT qa FROM QuizAttempt qa JOIN qa.quiz q WHERE qa.user.id = :userId " +
           "AND (:subjectId IS NULL OR q.subject.id = :subjectId) " +
           "AND (:difficulty IS NULL OR q.difficulty = :difficulty)")
    Page<QuizAttempt> findByUserIdWithFilters(
            @Param("userId") Long userId,
            @Param("subjectId") Long subjectId,
            @Param("difficulty") Difficulty difficulty,
            Pageable pageable);
    
    @Query("SELECT u, AVG(qa.accuracyPercentage), MAX(u.streakCount) " +
           "FROM QuizAttempt qa JOIN qa.user u " +
           "WHERE qa.completedAt >= :weekStart " +
           "GROUP BY u.id ORDER BY AVG(qa.accuracyPercentage) DESC")
    List<Object[]> findWeeklyPerformance(@Param("weekStart") LocalDateTime weekStart, int limit);
    
    @Query("SELECT u, AVG(qa.accuracyPercentage), MAX(u.streakCount) " +
           "FROM QuizAttempt qa JOIN qa.user u JOIN qa.quiz q " +
           "WHERE q.subject.id = :subjectId " +
           "GROUP BY u.id ORDER BY AVG(qa.accuracyPercentage) DESC")
    List<Object[]> findSubjectPerformance(@Param("subjectId") Long subjectId, int limit);
}
