package com.studysphere.service;

import com.studysphere.dto.TopicDto;
import java.util.List;

public interface TopicService {
    TopicDto addTopic(Long subjectId, TopicDto topicDto, String email);

    TopicDto updateTopic(Long id, TopicDto topicDto, String email);

    TopicDto markComplete(Long id, String email);

    void deleteTopic(Long id, String email);

    List<TopicDto> getTopicsBySubject(Long subjectId, String email);
}
