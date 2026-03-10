package com.studysphere.repository;

import com.studysphere.entity.AiCallSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AiCallSessionRepository extends JpaRepository<AiCallSession, Long> {
    Optional<AiCallSession> findBySessionId(String sessionId);
}
