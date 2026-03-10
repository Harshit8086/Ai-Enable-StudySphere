package com.studysphere.repository;

import com.studysphere.entity.StudyFlowSession;
import com.studysphere.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StudyFlowSessionRepository extends JpaRepository<StudyFlowSession, Long> {
    List<StudyFlowSession> findByUserOrderByCreatedAtDesc(User user);
}
