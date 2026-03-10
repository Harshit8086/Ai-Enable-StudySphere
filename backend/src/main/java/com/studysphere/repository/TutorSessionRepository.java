package com.studysphere.repository;

import com.studysphere.entity.TutorSession;
import com.studysphere.entity.TutorSessionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TutorSessionRepository extends JpaRepository<TutorSession, Long> {
    List<TutorSession> findByUserEmailOrderByCreatedAtDesc(String userEmail);

    List<TutorSession> findByUserEmailAndStatusOrderByCreatedAtDesc(String userEmail, TutorSessionStatus status);

    Optional<TutorSession> findByIdAndUserEmail(Long id, String userEmail);
}
