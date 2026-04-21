import api from "./client";

export const quizHistoryService = {
  getQuizHistory: (page = 0, size = 10, subjectId = null, difficulty = null) => {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("size", size.toString());
    if (subjectId) params.append("subjectId", subjectId.toString());
    if (difficulty) params.append("difficulty", difficulty);

    return api.get(`/quizzes/history?${params.toString()}`);
  },

  getQuizAttemptDetails: (attemptId) => {
    return api.get(`/quizzes/history/${attemptId}`);
  },
};
