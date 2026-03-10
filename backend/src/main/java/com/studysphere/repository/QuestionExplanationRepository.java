package com.studysphere.repository;

import com.studysphere.entity.QuestionExplanation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionExplanationRepository extends JpaRepository<QuestionExplanation, Long> {

    List<QuestionExplanation> findByQuizAttemptIdAndUserId(Long quizAttemptId, Long userId);

    List<QuestionExplanation> findByQuizAttemptId(Long quizAttemptId);
}
