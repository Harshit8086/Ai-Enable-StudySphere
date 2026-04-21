import api from "./client";

export interface QuestionExplanation {
  questionId: number;
  question_id?: number;
  questionText: string;
  question_text?: string;
  userAnswer: string;
  user_answer?: string;
  correctAnswer: string;
  correct_answer?: string;
  isCorrect: boolean;
  is_correct?: boolean;
  explanationText: string;
  explanation_text?: string;
  improvementSuggestion: string;
  improvement_suggestive?: string;
}

export interface Quiz3DReviewData {
  quizId: number;
  quizTitle: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  accuracyPercentage: number;
  questions: Question3DData[];
}

export interface Question3DData {
  questionId: number;
  isCorrect: boolean;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  marks: number;
  topicName: string;
  positionIndex: number;
}

export interface ExplainRequest {
  questionId: number;
  userAnswer: string;
}

export interface ExplainResponse {
  explanationText: string;
  explanation_text?: string;
}

export const quizAiApi = {
  getExplanations: (attemptId: number) =>
    api.get<QuestionExplanation[]>(`/quizzes/history/${attemptId}/explanations`),

  get3DReviewData: (attemptId: number) =>
    api.get<Quiz3DReviewData>(`/quizzes/${attemptId}/3d-review-data`),

  explainQuestion: (data: ExplainRequest) =>
    api.post<ExplainResponse>("/quiz/explain", data),
};
