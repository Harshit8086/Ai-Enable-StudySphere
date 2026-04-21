package com.studysphere.repository;

import com.studysphere.entity.Subject;
import com.studysphere.entity.Topic;
import com.studysphere.entity.TopicStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TopicRepository extends JpaRepository<Topic, Long> {
    List<Topic> findBySubject(Subject subject);

    List<Topic> findBySubjectAndStatusNot(Subject subject, TopicStatus status);
}
