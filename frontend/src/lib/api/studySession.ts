import api from "./client";

export interface StudySession {
    id: number;
    subject: string;
    topics: string[];
    youtubeUrl?: string;
    videoUrl?: string;
    transcript?: string;
    notes?: string;
    quiz?: any;
    pdfPath?: string;
    createdAt: string;
    thumbnailUrl?: string;
}

export interface CreateSessionRequest {
    subject: string;
    topics: string[];
    youtubeUrl?: string;
    uploadFile?: File;
}

export const studySessionApi = {
    create: async (data: CreateSessionRequest) => {
        const formData = new FormData();
        formData.append("subject", data.subject);
        formData.append("topics", JSON.stringify(data.topics));
        if (data.youtubeUrl) formData.append("youtubeUrl", data.youtubeUrl);
        if (data.uploadFile) formData.append("uploadFile", data.uploadFile);

        const response = await api.post<StudySession>("/session/create", formData, {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        });
        return response.data;
    },

    getById: async (id: number | string) => {
        const response = await api.get<StudySession>(`/session/${id}`);
        return response.data;
    },

    update: async (id: number | string, data: Partial<StudySession>) => {
        const response = await api.put<StudySession>(`/session/update/${id}`, data);
        return response.data;
    },

    getAll: async () => {
        const response = await api.get<StudySession[]>("/session/all");
        return response.data;
    },
};

