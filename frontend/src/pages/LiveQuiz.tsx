import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  CheckCircle,
  XCircle,
  Loader2,
  Wifi,
  WifiOff,
} from "lucide-react";
import confetti from "canvas-confetti";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  QuestionCard,
  TimerBar,
  LiveLeaderboard,
  ResultCard,
} from "@/components/multiplayer";
import { useMultiplayer, GameStatus } from "@/hooks/useMultiplayer";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { multiplayerApi } from "@/lib/api/multiplayer";

export default function LiveQuiz() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [lastFiveSeconds, setLastFiveSeconds] = useState(false);

  const {
    room,
    question,
    timeRemaining,
    leaderboard,
    answerResult,
    status,
    isConnected,
    error,
    isHost,
    connect,
    disconnect,
    sendAnswer,
    nextQuestion,
    syncQuestion,
  } = useMultiplayer();

  // Fetch current game state when joining mid-game
  useEffect(() => {
    const fetchGameState = async () => {
      if (!roomId) return;
      try {
        const res = await multiplayerApi.getGameState(roomId);
        if (res.data && res.data.status === "STARTED" && res.data.questionText) {
          syncQuestion({
            roomId: roomId,
            questionIndex: res.data.currentQuestionIndex,
            totalQuestions: res.data.totalQuestions,
            questionText: res.data.questionText,
            options: res.data.options,
            timeLimit: 30, // Always use 30 seconds for question time
            marks: res.data.marks,
          });
          // Also set the correct time remaining
          if (res.data.timeRemaining) {
            // Time remaining is handled by the WebSocket timer subscription
          }
        }
      } catch (e) {
        console.error("Error fetching game state:", e);
      }
    };
    
    fetchGameState();
  }, [roomId]);

  useEffect(() => {
    if (roomId && user) {
      connect();
    }
    return () => {
      disconnect();
    };
  }, [roomId, user]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  useEffect(() => {
    if (answerResult?.correct) {
      confetti({
        particleCount: 50,
        spread: 50,
        origin: { y: 0.7 },
      });
    }
  }, [answerResult]);

  // Auto-advance after results shown
  useEffect(() => {
    if (status === "results") {
      const timer = setTimeout(() => {
        if (isHost) {
          nextQuestion();
        }
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [status, isHost, nextQuestion]);

  // Navigate to results when game is finished
  useEffect(() => {
    if ((status === "finished" || status === "results") && roomId) {
      const questionNumber = question?.questionIndex || 0;
      const totalQuestions = question?.totalQuestions || 5;
      
      // If we're at the last question and have results, navigate to result page
      if (questionNumber >= totalQuestions && status === "results") {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
        });
        const timer = setTimeout(() => {
          navigate(`/multiplayer/result/${roomId}`);
        }, 3000);
        return () => clearTimeout(timer);
      }
    }
  }, [status, roomId, navigate, question]);

  // Alert sound in last 5 seconds
  useEffect(() => {
    if (timeRemaining <= 5 && timeRemaining > 0 && !answerResult) {
      setLastFiveSeconds(true);
      // Play beep sound
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.2);
    } else if (timeRemaining > 5) {
      setLastFiveSeconds(false);
    }
  }, [timeRemaining, answerResult]);

  // Handle answer selection - auto submit
  const handleSelectAnswer = (answer: string) => {
    if (answerResult || selectedAnswer) return; // Already answered or locked
    setSelectedAnswer(answer);
    console.log("Auto-submitting answer:", answer);
    sendAnswer(answer);
  };

  useEffect(() => {
    console.log("Question changed:", question?.questionIndex, question?.questionText?.substring(0, 30));
  }, [question]);

  useEffect(() => {
    console.log("Status changed:", status, "Question:", question?.questionIndex);
  }, [status, question]);

  // Reset selected answer when question changes
  useEffect(() => {
    if (question) {
      setSelectedAnswer(null);
      setShowResult(false);
      setLastFiveSeconds(false);
    }
  }, [question?.questionIndex]);

  if (status === "connecting" || !room) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground mb-2">Connecting to game...</p>
            <div className={cn(
              "flex items-center justify-center gap-2 text-sm",
              isConnected ? "text-green-500" : "text-yellow-500"
            )}>
              {isConnected ? <Wifi size={16} /> : <WifiOff size={16} />}
              {isConnected ? "Connected" : "Reconnecting..."}
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (status === "finished") {
    const xpEarned = answerResult 
      ? answerResult.totalScore * 2 + (answerResult.correct ? 5 : 0) 
      : leaderboard.find(p => p.playerId === user?.id)?.score || 0;
    
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto py-8 px-4">
          <ResultCard
            players={leaderboard}
            currentPlayerId={user?.id || 0}
            xpEarned={xpEarned}
            onPlayAgain={() => navigate("/multiplayer")}
          />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto py-6 px-4">
        <div className="flex items-center justify-between mb-4">
          <div className={cn(
            "flex items-center gap-2 text-sm",
            isConnected ? "text-green-500" : "text-red-500"
          )}>
            {isConnected ? <Wifi size={16} /> : <WifiOff size={16} />}
            {isConnected ? "Live" : "Disconnected"}
          </div>
          {room && (
            <div className="text-sm text-muted-foreground">
              {room.subjectName} • {room.difficulty}
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-[1fr,320px] gap-6">
          <div className="space-y-4">
            {question && (
              <>
                <div className="glass-strong rounded-xl p-4 border border-border/50">
                  <TimerBar
                    timeRemaining={timeRemaining}
                    totalTime={question.timeLimit}
                  />
                  <Progress
                    value={(question.questionIndex / question.totalQuestions) * 100}
                    className="mt-3 h-1"
                  />
                  <p className="text-xs text-muted-foreground mt-2 text-center">
                    Question {question.questionIndex} of {question.totalQuestions}
                  </p>
                </div>

                <AnimatePresence mode="wait">
                  <QuestionCard
                    key={question.questionIndex}
                    question={question}
                    selectedAnswer={selectedAnswer}
                    onSelectAnswer={handleSelectAnswer}
                    disabled={!!answerResult}
                    showResult={showResult}
                    correctAnswer={answerResult?.correctAnswer}
                    isLastFive={lastFiveSeconds}
                  />
                </AnimatePresence>

                {answerResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "glass-strong rounded-xl p-4 border text-center",
                      answerResult.correct
                        ? "bg-green-500/10 border-green-500/50"
                        : "bg-red-500/10 border-red-500/50"
                    )}
                  >
                    <div className="flex items-center justify-center gap-2">
                      {answerResult.correct ? (
                        <>
                          <CheckCircle className="text-green-500" />
                          <span className="text-green-500 font-semibold">
                            Correct! +{answerResult.pointsEarned} pts
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="text-red-500" />
                          <span className="text-red-500 font-semibold">
                            Wrong! The answer was: {answerResult.correctAnswer}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Your score: {answerResult.totalScore}
                    </p>
                  </motion.div>
                )}

                {!answerResult && selectedAnswer && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-strong rounded-xl p-4 border border-primary/30 text-center"
                  >
                    <p className="text-primary font-medium">
                      Answer locked! Waiting for other players...
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Your answer: {selectedAnswer}
                    </p>
                  </motion.div>
                )}

                {!selectedAnswer && !answerResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-strong rounded-xl p-4 border border-yellow-500/30 text-center"
                  >
                    <p className="text-yellow-500 font-medium">
                      Select an answer to lock it in!
                    </p>
                  </motion.div>
                )}
              </>
            )}

            {!question && status === "playing" && (
              <div className="text-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
                <p className="text-muted-foreground mb-2">
                  {room.status === "WAITING" 
                    ? "Waiting for host to start..." 
                    : "Get ready for the first question..."}
                </p>
                <p className="text-sm text-muted-foreground">Questions are being prepared...</p>
              </div>
            )}
          </div>

          <div className="hidden lg:block">
            <LiveLeaderboard
              players={
                leaderboard.length > 0 
                  ? leaderboard 
                  : room.players?.map(p => ({
                      playerId: p.id,
                      playerName: p.name,
                      score: p.score,
                      correctAnswers: p.correctAnswers,
                      answered: false,
                    })) || []
              }
              currentPlayerId={user?.id}
            />
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
