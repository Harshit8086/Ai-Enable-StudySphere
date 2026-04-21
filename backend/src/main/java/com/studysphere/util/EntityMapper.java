package com.studysphere.util;

import com.studysphere.dto.*;
import com.studysphere.entity.*;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.factory.Mappers;

import java.util.List;

@Mapper(componentModel = "spring")
public interface EntityMapper {

    UserDto toDto(User user);

    SubjectDto toDto(Subject subject);

    List<SubjectDto> toSubjectDtoList(List<Subject> subjects);

    TopicDto toDto(Topic topic);

    List<TopicDto> toTopicDtoList(List<Topic> topics);

    @Mapping(source = "subject.id", target = "subjectId")
    @Mapping(source = "subject.name", target = "subjectName")
    StudySessionDto toDto(StudySession session);

    List<StudySessionDto> toStudySessionDtoList(List<StudySession> sessions);
}
