package com.studysphere.service.impl;

import com.studysphere.dto.SubjectDto;
import com.studysphere.entity.Subject;
import com.studysphere.entity.Topic;
import com.studysphere.entity.TopicStatus;
import com.studysphere.entity.User;
import com.studysphere.exception.ResourceNotFoundException;
import com.studysphere.repository.SubjectRepository;
import com.studysphere.repository.UserRepository;
import com.studysphere.service.SubjectService;
import com.studysphere.util.EntityMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SubjectServiceImpl implements SubjectService {

    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final EntityMapper entityMapper;

    public SubjectServiceImpl(SubjectRepository subjectRepository, UserRepository userRepository, EntityMapper entityMapper) {
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
        this.entityMapper = entityMapper;
    }

    @Override
    @Transactional
    public SubjectDto createSubject(SubjectDto subjectDto, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Subject subject = Subject.builder()
                .name(subjectDto.getName())
                .color(subjectDto.getColor())
                .targetDate(subjectDto.getTargetDate())
                .user(user)
                .completionPercentage(0.0)
                .build();

        return entityMapper.toDto(subjectRepository.save(subject));
    }

    @Override
    @Transactional
    public SubjectDto updateSubject(Long id, SubjectDto subjectDto, String email) {
        Subject subject = subjectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        if (!subject.getUser().getEmail().equals(email)) {
            throw new RuntimeException("Unauthorized");
        }

        subject.setName(subjectDto.getName());
        subject.setColor(subjectDto.getColor());
        subject.setTargetDate(subjectDto.getTargetDate());

        return entityMapper.toDto(subjectRepository.save(subject));
    }

    @Override
    @Transactional
    public void deleteSubject(Long id, String email) {
        Subject subject = subjectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        if (!subject.getUser().getEmail().equals(email)) {
            throw new RuntimeException("Unauthorized");
        }

        subjectRepository.delete(subject);
    }

    @Override
    public List<SubjectDto> getAllSubjects(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return entityMapper.toSubjectDtoList(subjectRepository.findByUser(user));
    }

    @Override
    @Transactional
    public void updateCompletionPercentage(Long subjectId) {
        Subject subject = subjectRepository.findById(subjectId)
                .orElseThrow(() -> new ResourceNotFoundException("Subject not found"));

        List<Topic> topics = subject.getTopics();
        if (topics.isEmpty()) {
            subject.setCompletionPercentage(0.0);
        } else {
            long completedCount = topics.stream()
                    .filter(t -> t.getStatus() == TopicStatus.COMPLETED)
                    .count();
            double percentage = (double) completedCount / topics.size() * 100;
            subject.setCompletionPercentage(percentage);
        }
        subjectRepository.save(subject);
    }
}
