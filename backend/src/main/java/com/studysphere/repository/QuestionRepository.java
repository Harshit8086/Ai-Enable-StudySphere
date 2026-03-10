package com.studysphere.repository;

import com.studysphere.entity.Question;
import com.studysphere.entity.Difficulty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface QuestionRepository extends JpaRepository<Question, Long> {
    List<Question> findByQuizId(Long quizId);
    
    @Query("SELECT q FROM Question q WHERE q.topic.id IN :topicIds AND q.difficulty = :difficulty ORDER BY RANDOM()")
    List<Question> findRandomQuestionsByTopicsAndDifficulty(
            @Param("topicIds") List<Long> topicIds, 
            @Param("difficulty") Difficulty difficulty,
            int limit);
    
    @Query("SELECT q FROM Question q WHERE q.topic.subject.id = :subjectId AND q.difficulty = :difficulty ORDER BY RANDOM()")
    List<Question> findRandomQuestionsBySubjectAndDifficulty(
            @Param("subjectId") Long subjectId, 
            @Param("difficulty") Difficulty difficulty,
            int limit);
    
    @Query("SELECT q FROM Question q WHERE q.topic.id IN :topicIds ORDER BY RANDOM()")
    List<Question> findRandomQuestionsByTopics(
            @Param("topicIds") List<Long> topicIds,
            int limit);
    
    @Query("SELECT q FROM Question q WHERE q.topic.subject.id = :subjectId ORDER BY RANDOM()")
    List<Question> findRandomQuestionsBySubject(
            @Param("subjectId") Long subjectId,
            int limit);
}
