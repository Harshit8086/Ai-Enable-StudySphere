import api from "./client";

export interface VideoResponseDTO {
    id: number;
    originalName: string;
    originalUrl: string;
    transcript: string;
    notes: string;
    videoPath: string;
    pdfUrl: string;
    noteId: string;
    createdAt: string;
}

export const videoApi = {
    processVideo: async (
        youtubeUrl: string | null,
        uploadFile: File | null,
        onProgress?: (progress: number) => void
    ) => {
        const formData = new FormData();
        if (youtubeUrl) formData.append("youtubeUrl", youtubeUrl);
        if (uploadFile) formData.append("uploadFile", uploadFile);

        const { data } = await api.post<VideoResponseDTO>("/video/process", formData, {
            onUploadProgress: (progressEvent) => {
                if (onProgress && progressEvent.total) {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    onProgress(percentCompleted);
                }
            },
        });
        return data;
    },

    generateNotes: async (id: number) => {
        const { data } = await api.post<VideoResponseDTO>(`/video/${id}/generate-notes`);
        return data;
    },

    getVideoNotes: async (id: number) => {
        const { data } = await api.get<VideoResponseDTO>(`/video/${id}/notes`);
        return data;
    },

    getMyVideos: async () => {
        const { data } = await api.get<VideoResponseDTO[]>("/video/my-videos");
        return data;
    },

    downloadPdf: async (id: number) => {
        const response = await api.get(`/video/${id}/download-pdf`, {
            responseType: "arraybuffer",
        });
        return response.data;
    },

    generateQuiz: async (videoId: number, existingQuestions: string[]) => {
        const { data } = await api.post<string>(`/video/${videoId}/generate-quiz`, existingQuestions);
        return data;
    },
    generateQuizFromContext: async (notes: string, existingQuestions: string[]) => {
        const { data } = await api.post<string>("/video/generate-quiz-from-context", { notes, existingQuestions });
        return data;
    },
    generatePdfFromContext: async (notes: string) => {
        const response = await api.post("/video/generate-pdf-from-context", { notes }, {
            responseType: 'arraybuffer',
        });
        return response.data;
    }
};
