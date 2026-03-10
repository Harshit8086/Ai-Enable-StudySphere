package com.studysphere.repository;

import com.studysphere.entity.AITutor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AITutorRepository extends JpaRepository<AITutor, Long> {
    List<AITutor> findByUserEmailOrderByCreatedAtDesc(String userEmail);

    Optional<AITutor> findByIdAndUserEmail(Long id, String userEmail);

    long countByUserEmail(String userEmail);
}
