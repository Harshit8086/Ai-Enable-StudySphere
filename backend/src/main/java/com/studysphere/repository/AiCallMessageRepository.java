package com.studysphere.repository;

import com.studysphere.entity.AiCallMessage;
import com.studysphere.entity.AiCallSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AiCallMessageRepository extends JpaRepository<AiCallMessage, Long> {
    List<AiCallMessage> findBySessionOrderByTimestampAsc(AiCallSession session);
}
