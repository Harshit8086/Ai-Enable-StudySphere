# StudySphere - AI-Powered Study Platform

StudySphere is a comprehensive, AI-driven education platform designed to enhance the learning experience through intelligent tutoring, automated content extraction, and real-time collaboration.

## 🚀 Key Features

*   **AI Tutor Video Calls**: Real-time voice interaction with an AI tutor during study sessions.
*   **Video-to-Notes**: Automatic extraction of high-quality study notes and summaries from YouTube videos.
*   **AI Quiz Generation**: Automatically create practice quizzes based on your study materials.
*   **Intelligent Caption Extraction**: Extracts and translates captions from educational videos for better accessibility.
*   **Collaborative Sessions**: Create and join study sessions with synchronized content.
*   **Progress Tracking**: Monitor your learning journey with built-in analytics and leaderboards.

## 🛠️ Technology Stack

### Frontend
*   **Framework**: [React](https://reactjs.org/) with [Vite](https://vitejs.dev/)
*   **Styling**: [Tailwind CSS](https://tailwindcss.com/) & [Shadcn UI](https://ui.shadcn.com/)
*   **State Management**: [React Query](https://tanstack.com/query/latest)
*   **Real-time Collaboration**: [Stream Video SDK](https://getstream.io/video/) & [Socket.io](https://socket.io/)
*   **Animations**: [Framer Motion](https://www.framer.com/motion/) & [GSAP](https://gsap.com/)

### Backend
*   **Core**: [Spring Boot 3](https://spring.io/projects/spring-boot) (Java 21)
*   **Database**: [MySQL](https://www.mysql.com/) & [Redis](https://redis.io/) (for caching)
*   **Security**: [Spring Security](https://spring.io/projects/spring-security) with JWT
*   **AI Integration**: [Groq AI SDK](https://groq.com/) (Llama 3 models)
*   **Documentation**: [Swagger / OpenAPI](https://swagger.io/)

### AI Services (Python)
*   **Speech-to-Text**: [OpenAI Whisper](https://github.com/openai/whisper)
*   **Large Language Model**: Llama-3.3-70B via [Groq](https://groq.com/)
*   **Text-to-Speech**: [gTTS](https://github.com/pndurette/gTTS) & Local TTS Service

## ⚙️ Getting Started

### Prerequisites
*   Java 21
*   Node.js & npm/bun
*   Python 3.10+
*   MySQL & Redis

### 1. Setup Backend
1. Navigate to the `backend` directory.
2. Create an `application.yml` (based on the provided template).
3. Set your environment variables:
    ```powershell
    $env:GROQ_API_KEY = "your_key"
    $env:YOUTUBE_API_KEY = "your_key"
    $env:STREAM_API_KEY = "your_key"
    $env:STREAM_API_SECRET = "your_key"
    ```
4. Run `./mvnw spring-boot:run`

### 2. Setup AI Services (Python)
1. Install dependencies: `pip install -r requirements.txt` (or manually: `whisper`, `fastapi`, `uvicorn`, `groq`, `deep_translator`, `gTTS`).
2. Run the Whisper service: `python whisper_service.py`

### 3. Setup Frontend
1. Navigate to the `frontend` directory.
2. Install dependencies: `npm install`
3. Run the development server: `npm run dev`

## 🛡️ License
This project is licensed under the MIT License - see the LICENSE file for details.
