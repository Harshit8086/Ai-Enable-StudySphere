package com.studysphere.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class YouTubeVideoDto {
    private String title;
    private String videoId;
    private String thumbnail;
    private String channel;
    private String duration;
    private boolean isPlaylist;
    private String playlistId;
}
