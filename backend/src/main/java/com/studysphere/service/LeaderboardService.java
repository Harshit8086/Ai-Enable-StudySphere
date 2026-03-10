package com.studysphere.service;

import com.studysphere.dto.LeaderboardEntryDTO;
import com.studysphere.dto.PagedResponse;

import java.util.List;

public interface LeaderboardService {
    
    PagedResponse<LeaderboardEntryDTO> getGlobalLeaderboard(int page, int size);
    
    PagedResponse<LeaderboardEntryDTO> getWeeklyLeaderboard(int page, int size);
    
    PagedResponse<LeaderboardEntryDTO> getSubjectLeaderboard(Long subjectId, int page, int size);
    
    List<LeaderboardEntryDTO> getTop3Leaderboard();
    
    void refreshLeaderboardCache();
}
