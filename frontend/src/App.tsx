import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/context/ThemeContext";
import { AuthProvider } from "@/context/AuthContext";
import { SidebarProvider } from "@/context/SidebarContext";
import { MultiplayerProvider } from "@/context/MultiplayerContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Subjects from "./pages/Subjects";
import Topics from "./pages/Topics";
import TimerPage from "./pages/TimerPage";
import Analytics from "./pages/Analytics";
import Assistant from "./pages/Assistant";
import Achievements from "./pages/Achievements";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import QuizGeneratorPage from "./pages/QuizGeneratorPage";
import QuizAttemptPage from "./pages/QuizAttemptPage";
import QuizResultPage from "./pages/QuizResultPage";
import QuizHistoryPage from "./pages/QuizHistoryPage";
import QuizReviewPage from "./pages/QuizReviewPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import Quiz3DReviewPage from "./pages/Quiz3DReviewPage";
import MultiplayerLobby from "./pages/MultiplayerLobby";
import RoomWaiting from "./pages/RoomWaiting";
import LiveQuiz from "./pages/LiveQuiz";
import MultiplayerResult from "./pages/MultiplayerResult";
import VideoToNotes from "./pages/VideoToNotes";
import CreateSession from "./pages/CreateSession";
import Sessions from "./pages/Sessions";
import MySessions from "./pages/MySessions";
import CallRoom from "./pages/CallRoom";
import SessionDetails from "./pages/SessionDetails";
import CallLobby from "./pages/CallLobby";
import { StreamVideoProvider } from "./context/StreamVideoContext";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ThemeProvider>
        <AuthProvider>
          <SidebarProvider>
            <StreamVideoProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <Routes>
                  <Route path="/" element={<Landing />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/subjects" element={<Subjects />} />
                  <Route path="/topics" element={<Topics />} />
                  <Route path="/timer" element={<TimerPage />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/assistant" element={<Assistant />} />
                  <Route path="/achievements" element={<Achievements />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/quiz" element={<QuizGeneratorPage />} />
                  <Route path="/quiz/:quizId" element={<QuizAttemptPage />} />
                  <Route path="/quiz/result/:attemptId" element={<QuizResultPage />} />
                  <Route path="/quiz/history" element={<QuizHistoryPage />} />
                  <Route path="/quiz/history/:attemptId" element={<QuizReviewPage />} />
                  <Route path="/quiz/3d-review/:attemptId" element={<Quiz3DReviewPage />} />
                  <Route path="/leaderboard" element={<LeaderboardPage />} />
                  <Route path="/multiplayer" element={<MultiplayerLobby />} />
                  <Route path="/multiplayer/room/:roomId" element={
                    <MultiplayerProvider>
                      <RoomWaiting />
                    </MultiplayerProvider>
                  } />
                  <Route path="/multiplayer/game/:roomId" element={
                    <MultiplayerProvider>
                      <LiveQuiz />
                    </MultiplayerProvider>
                  } />
                  <Route path="/multiplayer/result/:roomId" element={<MultiplayerResult />} />
                  <Route path="/video-notes" element={<VideoToNotes />} />
                  <Route path="/study-flow" element={<VideoToNotes />} />
                  <Route path="/create-session" element={<CreateSession />} />
                  <Route path="/sessions" element={<Sessions />} />
                  <Route path="/my-sessions" element={<MySessions />} />
                  <Route path="/meetings" element={<MySessions />} />
                  <Route path="/meetings/:callId" element={<SessionDetails />} />
                  <Route path="/lobby/:callId" element={<CallLobby />} />
                  <Route path="/call/:callId" element={<CallRoom />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </TooltipProvider>
            </StreamVideoProvider>
          </SidebarProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
