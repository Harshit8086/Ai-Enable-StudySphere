package com.studysphere.dto;

import lombok.*;
import com.studysphere.entity.Difficulty;
import com.studysphere.entity.TopicStatus;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TopicDto {
    private Long id;
    private String title;
    private TopicStatus status;
    private Difficulty difficulty;
    private String notes;
}
