package com.studysphere.service;

import com.studysphere.dto.SubjectDto;
import com.studysphere.entity.User;
import java.util.List;

public interface SubjectService {
    SubjectDto createSubject(SubjectDto subjectDto, String email);

    SubjectDto updateSubject(Long id, SubjectDto subjectDto, String email);

    void deleteSubject(Long id, String email);

    List<SubjectDto> getAllSubjects(String email);

    void updateCompletionPercentage(Long subjectId);
}
