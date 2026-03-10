package com.studysphere.service.impl;

import com.studysphere.dto.TopicDto;
import com.studysphere.entity.Subject;
import com.studysphere.entity.Topic;
import com.studysphere.entity.TopicStatus;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.SubjectRepository;
import com.studysphere.repository.TopicRepository;
import com.studysphere.service.SubjectService;
import com.studysphere.service.TopicService;
import com.studysphere.util.EntityMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TopicServiceImpl implements TopicService {

    private final TopicRepository topicRepository;
    private final SubjectRepository subjectRepository;
    private final SubjectService subjectService;
    private final EntityMapper entityMapper;

    public TopicServiceImpl(TopicRepository topicRepository, SubjectRepository subjectRepository, 
                           SubjectService subjectService, EntityMapper entityMapper) {
        this.topicRepository = topicRepository;
        this.subjectRepository = subjectRepository;
        this.subjectService = subjectService;
        this.entityMapper = entityMapper;
    }

    @Override
    @Transactional
    public TopicDto addTopic(Long subjectId, TopicDto topicDto, String email) {
        Subject subject = subjectRepository.findById(subjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        if (!subject.getUser().getEmail().equals(email)) {
            throw new RuntimeException("Unauthorized");
        }

        Topic topic = Topic.builder()
                .title(topicDto.getTitle())
                .status(TopicStatus.PENDING)
                .difficulty(topicDto.getDifficulty())
                .notes(topicDto.getNotes())
                .subject(subject)
                .build();

        Topic saved = topicRepository.save(topic);
        subjectService.updateCompletionPercentage(subjectId);
        return entityMapper.toDto(saved);
    }

    @Override
    @Transactional
    public TopicDto updateTopic(Long id, TopicDto topicDto, String email) {
        Topic topic = topicRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found"));

        if (!topic.getSubject().getUser().getEmail().equals(email)) {
            throw new RuntimeException("Unauthorized");
        }

        topic.setTitle(topicDto.getTitle());
        topic.setStatus(topicDto.getStatus());
        topic.setDifficulty(topicDto.getDifficulty());
        topic.setNotes(topicDto.getNotes());

        Topic saved = topicRepository.save(topic);
        subjectService.updateCompletionPercentage(topic.getSubject().getId());
        return entityMapper.toDto(saved);
    }

    @Override
    @Transactional
    public TopicDto markComplete(Long id, String email) {
        Topic topic = topicRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found"));

        if (!topic.getSubject().getUser().getEmail().equals(email)) {
            throw new RuntimeException("Unauthorized");
        }

        topic.setStatus(TopicStatus.COMPLETED);
        Topic saved = topicRepository.save(topic);
        subjectService.updateCompletionPercentage(topic.getSubject().getId());
        return entityMapper.toDto(saved);
    }

    @Override
    @Transactional
    public void deleteTopic(Long id, String email) {
        Topic topic = topicRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Topic not found"));

        if (!topic.getSubject().getUser().getEmail().equals(email)) {
            throw new RuntimeException("Unauthorized");
        }

        Long subjectId = topic.getSubject().getId();
        topicRepository.delete(topic);
        subjectService.updateCompletionPercentage(subjectId);
    }

    @Override
    public List<TopicDto> getTopicsBySubject(Long subjectId, String email) {
        Subject subject = subjectRepository.findById(subjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        if (!subject.getUser().getEmail().equals(email)) {
            throw new RuntimeException("Unauthorized");
        }

        return entityMapper.toTopicDtoList(topicRepository.findBySubject(subject));
    }
}
