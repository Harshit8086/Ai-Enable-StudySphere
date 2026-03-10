package com.studysphere.service;

import com.studysphere.dto.YouTubePlaylistResponseDto;
import com.studysphere.dto.YouTubeSearchResponseDto;

public interface YouTubeService {
    YouTubeSearchResponseDto search(String query);

    YouTubePlaylistResponseDto getPlaylist(String playlistId);
}
