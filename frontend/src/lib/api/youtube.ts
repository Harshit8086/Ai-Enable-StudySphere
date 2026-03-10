import api from "./client";

export interface YouTubeVideo {
    title: string;
    videoId: string | null;
    thumbnail: string;
    channel: string;
    duration: string;
    isPlaylist: boolean;
    playlistId: string | null;
}

export interface YouTubeSearchResponse {
    videos: YouTubeVideo[];
}

export interface YouTubePlaylistResponse {
    playlistTitle: string;
    videos: YouTubeVideo[];
}

export const youtubeApi = {
    search: async (query: string): Promise<YouTubeSearchResponse> => {
        const response = await api.get<YouTubeSearchResponse>("/youtube/search", {
            params: { q: query },
        });
        return response.data;
    },

    getPlaylist: async (playlistId: string): Promise<YouTubePlaylistResponse> => {
        const response = await api.get<YouTubePlaylistResponse>(
            `/youtube/playlist/${playlistId}`
        );
        return response.data;
    },
};
