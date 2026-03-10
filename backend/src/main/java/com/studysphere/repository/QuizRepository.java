package com.studysphere.repository;

import com.studysphere.entity.Quiz;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuizRepository extends JpaRepository<Quiz, Long> {
    List<Quiz> findByUserId(Long userId);
    List<Quiz> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Quiz> findBySubjectIdAndUserId(Long subjectId, Long userId);
}
