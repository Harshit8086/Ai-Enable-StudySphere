package com.studysphere.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LeaderboardEntryDTO {
    private Long userId;
    private String username;
    private Integer rank;
    private Integer totalXp;
    private Double averageAccuracy;
    private Integer streakCount;
    private Double leaderboardScore;
}
