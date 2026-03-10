package com.studysphere.repository;

import com.studysphere.entity.Meeting;
import com.studysphere.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MeetingRepository extends JpaRepository<Meeting, Long> {
    Optional<Meeting> findByCallId(String callId);

    List<Meeting> findByHostOrderByStartTimeDesc(User host);
}
