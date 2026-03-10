import api from "./client";

export interface DashboardData {
  totalStudyHours: number;
  weeklyHours: number;
  currentStreak: number;
  xpPoints: number;
  level: number;
  streakCount: number;
  focusScore: number;
  subjects: {
    id: number;
    name: string;
    color: string;
    progress: number;
    completedTopics: number;
    totalTopics: number;
    studyHours: number;
  }[];
}

export interface SubjectDistribution {
  labels: string[];
  data: number[];
  colors: string[];
}

export interface SubjectMastery {
  subjects: {
    id: number;
    name: string;
    color: string;
    totalTopics: number;
    completedTopics: number;
    mastery: number;
  }[];
}

export interface WeakTopics {
  weakTopics: string[];
}

export interface PerformanceSummary {
  totalStudyHours: number;
  weeklyAverageHours: number;
  topicsMastered: number;
  totalTopics: number;
  averageCompletion: number;
  topicsPerWeek: number;
}

export const analyticsApi = {
  getDashboard: () => api.get<DashboardData>("/analytics/dashboard"),
  getDistribution: () => api.get<SubjectDistribution>("/analytics/distribution"),
  getWeakTopics: () => api.get<WeakTopics>("/analytics/weak-topics"),
  getSubjectMastery: () => api.get<SubjectMastery>("/analytics/subject-mastery"),
  getPerformanceSummary: () => api.get<PerformanceSummary>("/analytics/performance-summary"),
};
