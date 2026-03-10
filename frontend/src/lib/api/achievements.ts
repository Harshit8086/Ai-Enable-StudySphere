import api from "./client";

export interface Achievement {
  id: number;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface UserAchievements {
  achievements: Achievement[];
}

export interface UserStats {
  xpPoints: number;
  level: number;
  streakCount: number;
  xpProgress: number;
  xpToNextLevel: number;
  totalStudyHours: number;
  earnedAchievements: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  icon: string;
}

export const achievementsApi = {
  getUserAchievements: () => api.get<UserAchievements>("/achievements"),
  getUserStats: () => api.get<UserStats>("/achievements/stats"),
  getAchievementDefinitions: () => api.get<AchievementDefinition[]>("/achievements/definitions"),
};
