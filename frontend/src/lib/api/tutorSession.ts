import api from "./client";

// ─── Types ──────────────────────────────────────────────────
export interface TutorSessionDto {
    id: number;
    userEmail: string;
    title: string;
    tutorName: string;
    status: string;
    duration: string | null;
    summary: string | null;
    concepts: string | null;
    transcript: string | null;
    quizJson: string | null;
    aiCallSessionId: string | null;
    aiInstructions: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface AITutorDto {
    id: number;
    userEmail: string;
    name: string;
    emoji: string;
    instructions: string;
    createdAt: string;
}

export interface AiCallSessionDto {
    id: number;
    sessionId: string;
    userEmail: string;
    videoTitle: string;
    notes: string;
    quizJson: string;
    createdAt: string;
}

export interface AiCallMessageDto {
    id: number;
    role: string;
    transcriptText: string;
    answerText: string;
    audioBase64: string;
    audioFormat: string;
    timestamp: string;
}

// ─── Tutor Session API ──────────────────────────────────────
export const tutorSessionApi = {
    create: (title: string, tutorName: string) =>
        api.post<TutorSessionDto>("/tutor-sessions", { title, tutorName }),

    getAll: () => api.get<TutorSessionDto[]>("/tutor-sessions"),

    getById: (id: number) => api.get<TutorSessionDto>(`/tutor-sessions/${id}`),

    updateStatus: (id: number, status: string) =>
        api.patch<TutorSessionDto>(`/tutor-sessions/${id}/status`, { status }),

    update: (id: number, data: Partial<TutorSessionDto>) =>
        api.put<TutorSessionDto>(`/tutor-sessions/${id}`, data),

    delete: (id: number) => api.delete(`/tutor-sessions/${id}`),
};

// ─── AI Tutor API ───────────────────────────────────────────
export const aiTutorApi = {
    create: (name: string, emoji: string, instructions: string) =>
        api.post<AITutorDto>("/ai-tutors", { name, emoji, instructions }),

    getAll: () => api.get<AITutorDto[]>("/ai-tutors"),

    delete: (id: number) => api.delete(`/ai-tutors/${id}`),
};

// ─── AI Call WebSocket URL ───────────────────────────────────
export const AI_CALL_WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';

// ─── AI Call API (HTTP — session management + history) ───────
export const aiCallApi = {
    startSession: (sessionId: string, videoTitle?: string, notes?: string, quizJson?: string, tutorInstructions?: string) =>
        api.post<AiCallSessionDto>("/ai-call/start-session", {
            sessionId,
            videoTitle,
            notes,
            quizJson,
            tutorInstructions,
        }),

    /** @deprecated Legacy blob-based audio sending — kept as fallback. Use WebSocket streaming instead. */
    sendAudio: (sessionId: string, audioBlob: Blob) => {
        const formData = new FormData();
        formData.append("sessionId", sessionId);
        formData.append("audio", audioBlob, "recording.wav");
        return api.post<AiCallMessageDto>("/ai-call/send-audio", formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
    },

    getHistory: (sessionId: string) =>
        api.get<AiCallMessageDto[]>("/ai-call/history", {
            params: { sessionId },
        }),
};
