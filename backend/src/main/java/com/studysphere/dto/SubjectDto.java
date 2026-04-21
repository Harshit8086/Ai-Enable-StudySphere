package com.studysphere.dto;

import lombok.*;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SubjectDto {
    private Long id;
    private String name;
    private String color;
    private LocalDate targetDate;
    private Double completionPercentage;
    private List<TopicDto> topics;
}
