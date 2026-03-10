package com.studysphere.controller;

import com.studysphere.dto.YouTubePlaylistResponseDto;
import com.studysphere.dto.YouTubeSearchResponseDto;
import com.studysphere.service.YouTubeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/youtube")
@RequiredArgsConstructor
public class YouTubeController {

    private final YouTubeService youTubeService;

    /**
     * GET /api/youtube/search?q={query}
     * Search YouTube for videos and playlists matching the query.
     */
    @GetMapping("/search")
    public ResponseEntity<YouTubeSearchResponseDto> search(@RequestParam("q") String query) {
        return ResponseEntity.ok(youTubeService.search(query));
    }

    /**
     * GET /api/youtube/playlist/{playlistId}
     * Fetch all videos in a YouTube playlist.
     */
    @GetMapping("/playlist/{playlistId}")
    public ResponseEntity<YouTubePlaylistResponseDto> getPlaylist(@PathVariable String playlistId) {
        return ResponseEntity.ok(youTubeService.getPlaylist(playlistId));
    }
}
