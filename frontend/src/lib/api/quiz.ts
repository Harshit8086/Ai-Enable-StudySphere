import api from "./client";

export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type QuestionType = "MCQ" | "TRUE_FALSE" | "SHORT_ANSWER";
export type PerformanceLevel = "WEAK" | "AVERAGE" | "STRONG";

export interface Topic {
  id: number;
  title?: string;
  name?: string;
  subjectId?: number;
}

export interface Subject {
  id: number;
  name: string;
  color: string;
}

export interface Question {
  id: number;
  questionText: string;
  type: QuestionType;
  options: string[];
  difficulty: Difficulty;
  marks: number;
}

export interface Quiz {
  id: number;
  title: string;
  difficulty: Difficulty;
  totalMarks: number;
  timeLimitMinutes: number;
  timeLimitSeconds: number;
  subjectId: number;
  subjectName: string;
  createdAt: string;
  questions: Question[];
}

export interface QuizGenerationRequest {
  subjectId: number;
  topicIds: number[];
  difficulty: Difficulty;
  numberOfQuestions: number;
  timeLimitMinutes?: number;
}

export interface QuestionResult {
  questionId: number;
  questionText: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  marksObtained: number;
}

export interface QuizAttemptResponse {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  score: number;
  accuracyPercentage: number;
  performanceLevel: PerformanceLevel;
  suggestedNextDifficulty: Difficulty;
  completedAt: string;
  questionResults: QuestionResult[];
}

export interface SubjectPerformance {
  subjectId: number;
  subjectName: string;
  averageAccuracy: number;
  attemptCount: number;
}

export interface PerformanceSummary {
  totalQuizzesAttempted: number;
  averageAccuracy: number;
  recommendedDifficulty: Difficulty;
  weakSubjects: SubjectPerformance[];
  strongSubjects: SubjectPerformance[];
  performanceByDifficulty: Record<string, number>;
}

export const quizApi = {
  generateQuiz: (data: QuizGenerationRequest) =>
    api.post<Quiz>("/quizzes/generate", data),

  getQuizById: (id: number) =>
    api.get<Quiz>(`/quizzes/${id}`),

  getQuizHistory: () =>
    api.get<Quiz[]>("/quizzes/history"),

  getAllQuizzes: () =>
    api.get<Quiz[]>("/quizzes"),

  submitQuizAttempt: (quizId: number, answers: Record<number, string>) =>
    api.post<QuizAttemptResponse>("/quizzes/submit", { quizId, answers }),

  getPerformanceSummary: () =>
    api.get<PerformanceSummary>("/quizzes/performance-summary"),
};
