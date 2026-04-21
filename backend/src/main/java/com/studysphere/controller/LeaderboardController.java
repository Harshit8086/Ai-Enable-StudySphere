package com.studysphere.controller;

import com.studysphere.dto.*;
import com.studysphere.service.LeaderboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/leaderboard")
@Tag(name = "Leaderboard", description = "Leaderboard APIs")
public class LeaderboardController {

    private final LeaderboardService leaderboardService;

    public LeaderboardController(LeaderboardService leaderboardService) {
        this.leaderboardService = leaderboardService;
    }

    @GetMapping("/global")
    @Operation(summary = "Get global leaderboard", description = "Returns paginated global leaderboard sorted by score")
    public ResponseEntity<PagedResponse<LeaderboardEntryDTO>> getGlobalLeaderboard(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(leaderboardService.getGlobalLeaderboard(page, size));
    }

    @GetMapping("/weekly")
    @Operation(summary = "Get weekly leaderboard", description = "Returns paginated weekly leaderboard")
    public ResponseEntity<PagedResponse<LeaderboardEntryDTO>> getWeeklyLeaderboard(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(leaderboardService.getWeeklyLeaderboard(page, size));
    }

    @GetMapping("/subject/{subjectId}")
    @Operation(summary = "Get subject leaderboard", description = "Returns leaderboard for a specific subject")
    public ResponseEntity<PagedResponse<LeaderboardEntryDTO>> getSubjectLeaderboard(
            @PathVariable Long subjectId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(leaderboardService.getSubjectLeaderboard(subjectId, page, size));
    }

    @GetMapping("/top3")
    @Operation(summary = "Get top 3 leaderboard", description = "Returns top 3 users")
    public ResponseEntity<List<LeaderboardEntryDTO>> getTop3Leaderboard() {
        return ResponseEntity.ok(leaderboardService.getTop3Leaderboard());
    }

    @PostMapping("/refresh")
    @Operation(summary = "Refresh leaderboard cache", description = "Manually refresh the leaderboard cache")
    public ResponseEntity<Void> refreshLeaderboard() {
        leaderboardService.refreshLeaderboardCache();
        return ResponseEntity.ok().build();
    }
}
