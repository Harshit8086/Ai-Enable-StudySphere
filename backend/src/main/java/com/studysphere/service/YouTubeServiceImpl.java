package com.studysphere.service;

import com.studysphere.dto.YouTubePlaylistResponseDto;
import com.studysphere.dto.YouTubeSearchResponseDto;
import com.studysphere.dto.YouTubeVideoDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Slf4j
public class YouTubeServiceImpl implements YouTubeService {

    private final WebClient webClient;

    @Value("${youtube.api-key:}")
    private String apiKey;

    private static final String YT_BASE = "https://www.googleapis.com/youtube/v3";
    private static final int MAX_RESULTS = 12;

    public YouTubeServiceImpl(WebClient.Builder builder) {
        this.webClient = builder.baseUrl(YT_BASE).build();
    }

    // ─────────────────────────────────────────────
    // SEARCH
    // ─────────────────────────────────────────────
    @Override
    public YouTubeSearchResponseDto search(String query) {
        if (apiKey == null || apiKey.isBlank()) {
            log.warn("YouTube API key not configured – returning empty results");
            return new YouTubeSearchResponseDto(Collections.emptyList());
        }

        // 1. Search for videos AND playlists
        Map<String, Object> searchResponse = webClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/search")
                        .queryParam("part", "snippet")
                        .queryParam("q", query)
                        .queryParam("type", "video,playlist")
                        .queryParam("maxResults", MAX_RESULTS)
                        .queryParam("key", apiKey)
                        .build())
                .retrieve()
                .bodyToMono(Map.class)
                .block(Duration.ofSeconds(10));

        if (searchResponse == null)
            return new YouTubeSearchResponseDto(Collections.emptyList());

        List<Map<String, Object>> items = (List<Map<String, Object>>) searchResponse.getOrDefault("items",
                Collections.emptyList());

        // Collect video IDs to batch-fetch durations
        List<String> videoIds = items.stream()
                .filter(item -> "youtube#video".equals(getKind(item)))
                .map(item -> {
                    Map<String, Object> id = (Map<String, Object>) item.get("id");
                    return (String) id.get("videoId");
                })
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        Map<String, String> durations = fetchDurations(videoIds);

        List<YouTubeVideoDto> videos = items.stream().map(item -> {
            Map<String, Object> id = (Map<String, Object>) item.get("id");
            Map<String, Object> snippet = (Map<String, Object>) item.get("snippet");
            String kind = getKind(item);

            boolean isPlaylist = "youtube#playlist".equals(kind);
            String videoId = isPlaylist ? null : (String) id.get("videoId");
            String playlistId = isPlaylist ? (String) id.get("playlistId") : null;

            Map<String, Object> thumbs = (Map<String, Object>) snippet.getOrDefault("thumbnails",
                    Collections.emptyMap());
            String thumb = extractThumbnail(thumbs);

            String title = (String) snippet.getOrDefault("title", "");
            String channel = (String) snippet.getOrDefault("channelTitle", "");
            String duration = isPlaylist ? "Playlist" : durations.getOrDefault(videoId, "");

            return YouTubeVideoDto.builder()
                    .title(title)
                    .videoId(videoId)
                    .thumbnail(thumb)
                    .channel(channel)
                    .duration(duration)
                    .isPlaylist(isPlaylist)
                    .playlistId(playlistId)
                    .build();
        }).collect(Collectors.toList());

        return new YouTubeSearchResponseDto(videos);
    }

    // ─────────────────────────────────────────────
    // PLAYLIST
    // ─────────────────────────────────────────────
    @Override
    public YouTubePlaylistResponseDto getPlaylist(String playlistId) {
        if (apiKey == null || apiKey.isBlank()) {
            return new YouTubePlaylistResponseDto("Unknown Playlist", Collections.emptyList());
        }

        // 1. Get playlist title
        String playlistTitle = fetchPlaylistTitle(playlistId);

        // 2. Get playlist items (up to 50)
        List<Map<String, Object>> allItems = new ArrayList<>();
        String pageToken = null;
        do {
            final String token = pageToken;
            Map<String, Object> pageResponse = webClient.get()
                    .uri(uriBuilder -> {
                        var b = uriBuilder.path("/playlistItems")
                                .queryParam("part", "snippet")
                                .queryParam("playlistId", playlistId)
                                .queryParam("maxResults", 50)
                                .queryParam("key", apiKey);
                        if (token != null)
                            b.queryParam("pageToken", token);
                        return b.build();
                    })
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block(Duration.ofSeconds(10));

            if (pageResponse == null)
                break;
            List<Map<String, Object>> items = (List<Map<String, Object>>) pageResponse.getOrDefault("items",
                    Collections.emptyList());
            allItems.addAll(items);
            pageToken = (String) pageResponse.get("nextPageToken");
        } while (pageToken != null && allItems.size() < 200);

        // 3. Batch-fetch durations
        List<String> videoIds = allItems.stream()
                .map(item -> {
                    Map<String, Object> snippet = (Map<String, Object>) item.get("snippet");
                    Map<String, Object> resourceId = (Map<String, Object>) snippet.get("resourceId");
                    return resourceId != null ? (String) resourceId.get("videoId") : null;
                })
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        Map<String, String> durations = fetchDurations(videoIds);

        // 4. Build DTOs
        List<YouTubeVideoDto> videos = allItems.stream().map(item -> {
            Map<String, Object> snippet = (Map<String, Object>) item.get("snippet");
            Map<String, Object> resourceId = (Map<String, Object>) snippet.get("resourceId");
            String vId = resourceId != null ? (String) resourceId.get("videoId") : null;

            Map<String, Object> thumbs = (Map<String, Object>) snippet.getOrDefault("thumbnails",
                    Collections.emptyMap());
            String thumb = extractThumbnail(thumbs);

            return YouTubeVideoDto.builder()
                    .title((String) snippet.getOrDefault("title", ""))
                    .videoId(vId)
                    .thumbnail(thumb)
                    .channel((String) snippet.getOrDefault("videoOwnerChannelTitle", ""))
                    .duration(durations.getOrDefault(vId, ""))
                    .isPlaylist(false)
                    .build();
        }).filter(v -> v.getVideoId() != null).collect(Collectors.toList());

        return new YouTubePlaylistResponseDto(playlistTitle, videos);
    }

    // ─────────────────────────────────────────────
    // HELPERS
    // ─────────────────────────────────────────────

    private String fetchPlaylistTitle(String playlistId) {
        try {
            Map<String, Object> resp = webClient.get()
                    .uri(u -> u.path("/playlists")
                            .queryParam("part", "snippet")
                            .queryParam("id", playlistId)
                            .queryParam("key", apiKey)
                            .build())
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block(Duration.ofSeconds(10));
            if (resp == null)
                return "Playlist";
            List<Map<String, Object>> items = (List<Map<String, Object>>) resp.getOrDefault("items",
                    Collections.emptyList());
            if (items.isEmpty())
                return "Playlist";
            Map<String, Object> snippet = (Map<String, Object>) items.get(0).get("snippet");
            return (String) snippet.getOrDefault("title", "Playlist");
        } catch (Exception e) {
            return "Playlist";
        }
    }

    /**
     * Batch fetch ISO 8601 durations for up to 50 video IDs at a time,
     * convert to human-readable format (e.g. "12:34").
     */
    private Map<String, String> fetchDurations(List<String> videoIds) {
        Map<String, String> result = new HashMap<>();
        if (videoIds.isEmpty())
            return result;

        // YouTube API allows max 50 ids per request
        for (int i = 0; i < videoIds.size(); i += 50) {
            List<String> batch = videoIds.subList(i, Math.min(i + 50, videoIds.size()));
            String ids = String.join(",", batch);
            try {
                Map<String, Object> resp = webClient.get()
                        .uri(u -> u.path("/videos")
                                .queryParam("part", "contentDetails")
                                .queryParam("id", ids)
                                .queryParam("key", apiKey)
                                .build())
                        .retrieve()
                        .bodyToMono(Map.class)
                        .block(Duration.ofSeconds(10));

                if (resp == null)
                    continue;
                List<Map<String, Object>> items = (List<Map<String, Object>>) resp.getOrDefault("items",
                        Collections.emptyList());
                for (Map<String, Object> item : items) {
                    String vid = (String) item.get("id");
                    Map<String, Object> cd = (Map<String, Object>) item.get("contentDetails");
                    if (cd != null) {
                        String iso = (String) cd.get("duration");
                        result.put(vid, parseDuration(iso));
                    }
                }
            } catch (Exception e) {
                log.warn("Failed to fetch durations for batch: {}", e.getMessage());
            }
        }
        return result;
    }

    /**
     * Parses ISO 8601 duration (PT1H2M3S) → "1:02:03" or "2:03"
     */
    private String parseDuration(String iso) {
        if (iso == null)
            return "";
        try {
            Duration d = Duration.parse(iso);
            long h = d.toHours();
            long m = d.toMinutesPart();
            long s = d.toSecondsPart();
            if (h > 0)
                return String.format("%d:%02d:%02d", h, m, s);
            return String.format("%d:%02d", m, s);
        } catch (Exception e) {
            return "";
        }
    }

    private String getKind(Map<String, Object> item) {
        Map<String, Object> id = (Map<String, Object>) item.get("id");
        return id != null ? (String) id.get("kind") : "";
    }

    private String extractThumbnail(Map<String, Object> thumbs) {
        for (String key : new String[] { "medium", "high", "default" }) {
            if (thumbs.containsKey(key)) {
                Map<String, Object> t = (Map<String, Object>) thumbs.get(key);
                return (String) t.get("url");
            }
        }
        return "";
    }
}
