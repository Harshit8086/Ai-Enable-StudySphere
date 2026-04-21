import api from "./client";

export interface LeaderboardEntry {
  userId: number;
  username: string;
  rank: number;
  totalXp: number;
  averageAccuracy: number;
  streakCount: number;
  leaderboardScore: number;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export const leaderboardApi = {
  getGlobalLeaderboard: (page = 0, size = 10) =>
    api.get<PagedResponse<LeaderboardEntry>>(`/leaderboard/global?page=${page}&size=${size}`),

  getWeeklyLeaderboard: (page = 0, size = 10) =>
    api.get<PagedResponse<LeaderboardEntry>>(`/leaderboard/weekly?page=${page}&size=${size}`),

  getSubjectLeaderboard: (subjectId: number, page = 0, size = 10) =>
    api.get<PagedResponse<LeaderboardEntry>>(`/leaderboard/subject/${subjectId}?page=${page}&size=${size}`),

  getTop3Leaderboard: () =>
    api.get<LeaderboardEntry[]>("/leaderboard/top3"),
};
