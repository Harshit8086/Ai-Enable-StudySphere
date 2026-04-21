package com.studysphere.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class YouTubePlaylistResponseDto {
    private String playlistTitle;
    private List<YouTubeVideoDto> videos;
}
