package com.studysphere.dto;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {
    private Long id;
    private String name;
    private String email;
    private Double dailyGoalHours;
    private Integer streakCount;
    private Integer xpPoints;
    private Integer level;
}
