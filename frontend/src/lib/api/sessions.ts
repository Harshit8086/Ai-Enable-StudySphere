import api from "./client";

export interface StudySession {
  id: number;
  subjectId: number;
  subjectName: string;
  durationMinutes: number;
  sessionDate: string;
}

export interface CreateSessionRequest {
  subjectId: number;
  durationMinutes: number;
}

export interface WeeklyAnalytics {
  dailyHours: { day: string; hours: number }[];
  totalHours: number;
}

export interface MonthlyAnalytics {
  weeklyHours: { week: string; hours: number }[];
  totalHours: number;
}

export const sessionApi = {
  getAll: () => api.get<StudySession[]>("/sessions"),
  save: (subjectId: number, durationMinutes: number) =>
    api.post<StudySession>(`/sessions/subject/${subjectId}?durationMinutes=${durationMinutes}`),
  getWeeklyAnalytics: () => api.get<WeeklyAnalytics>("/sessions/analytics/weekly"),
  getMonthlyAnalytics: () => api.get<MonthlyAnalytics>("/sessions/analytics/monthly"),
};
