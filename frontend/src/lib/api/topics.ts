import api from "./client";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type TopicStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";

export interface Topic {
  id: number;
  subjectId: number;
  name: string;
  difficulty: Difficulty;
  completed: boolean;
  notes: string;
  createdAt: string;
  title?: string; // Add title as it's used in some components
  status?: TopicStatus; // Add status as it's used in some components
}

export interface CreateTopicRequest {
  title: string;
  difficulty: Difficulty;
  notes?: string;
}

export const topicApi = {
  getBySubject: (subjectId: number) => api.get<Topic[]>(`/topics/subject/${subjectId}`),
  add: (subjectId: number, data: CreateTopicRequest) =>
    api.post<Topic>(`/topics/subject/${subjectId}`, data),
  update: (id: number, data: Partial<CreateTopicRequest>) =>
    api.put<Topic>(`/topics/${id}`, data),
  markComplete: (id: number) => api.patch<Topic>(`/topics/${id}/complete`),
  delete: (id: number) => api.delete(`/topics/${id}`),
};
