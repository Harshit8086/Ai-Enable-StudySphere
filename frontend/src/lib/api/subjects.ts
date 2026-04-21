import api from "./client";

export interface Subject {
  id: number;
  name: string;
  color: string;
  targetDate: string;
  completionPercentage: number;
}

export interface CreateSubjectRequest {
  name: string;
  color: string;
  targetDate: string;
}

export const subjectApi = {
  getAll: () => api.get<Subject[]>("/subjects"),
  create: (data: CreateSubjectRequest) => api.post<Subject>("/subjects", data),
  update: (id: number, data: Partial<CreateSubjectRequest>) => api.put<Subject>(`/subjects/${id}`, data),
  delete: (id: number) => api.delete(`/subjects/${id}`),
};
