import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { wsService, RoomResponse, QuestionMessage, PlayerScoreMessage, AnswerResultMessage } from "@/lib/api/multiplayer";
import { multiplayerApi } from "@/lib/api/multiplayer";
import { useAuth } from "@/context/AuthContext";

export type GameStatus = "connecting" | "waiting" | "playing" | "results" | "finished";

interface UseMultiplayerReturn {
  room: RoomResponse | null;
  question: QuestionMessage | null;
  timeRemaining: number;
  leaderboard: PlayerScoreMessage[];
  answerResult: AnswerResultMessage | null;
  status: GameStatus;
  isConnected: boolean;
  error: string | null;
  isHost: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  sendAnswer: (answer: string) => void;
  startGame: () => void;
  nextQuestion: () => void;
  refreshRoom: () => Promise<void>;
  syncQuestion: (question: QuestionMessage) => void;
}

export function useMultiplayer(): UseMultiplayerReturn {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [room, setRoom] = useState<RoomResponse | null>(null);
  const [question, setQuestion] = useState<QuestionMessage | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [leaderboard, setLeaderboard] = useState<PlayerScoreMessage[]>([]);
  const [answerResult, setAnswerResult] = useState<AnswerResultMessage | null>(null);
  const [status, setStatus] = useState<GameStatus>("connecting");
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isHost, setIsHost] = useState(false);

  const subscriptionsRef = useRef<(() => void)[]>([]);

  const refreshRoom = useCallback(async () => {
    if (!roomId) return;
    try {
      const res = await multiplayerApi.getRoom(roomId);
      setRoom(res.data);
      setIsHost(res.data.hostId === user?.id);
      
      if (res.data.status === "STARTED") {
        setStatus("playing");
      } else if (res.data.status === "FINISHED") {
        setStatus("finished");
      }
    } catch (e) {
      console.error("Error fetching room:", e);
    }
  }, [roomId, user]);

  const connect = useCallback(async () => {
    if (!roomId || !user) return;

    setStatus("connecting");
    setError(null);

    try {
      await wsService.connect(roomId);
      setIsConnected(true);
      await refreshRoom();

      const unsubRoom = wsService.on(`/topic/room/${roomId}`, (data: any) => {
        console.log("Room update received:", data);
        if (data.status === "STARTED") {
          setStatus("playing");
        } else if (data.status === "FINISHED") {
          setStatus("finished");
        }
        if (data.players) {
          setRoom((prev) => prev ? { ...prev, players: data.players, currentPlayers: data.currentPlayers } : null);
        }
      });
      subscriptionsRef.current.push(unsubRoom);

      const unsubQuestion = wsService.on(`/topic/room/${roomId}/question`, (data: QuestionMessage) => {
        console.log("Received question:", data.questionIndex, data.questionText?.substring(0, 50));
        setQuestion(data);
        setTimeRemaining(data.timeLimit);
        setAnswerResult(null);
        setStatus("playing");
      });
      subscriptionsRef.current.push(unsubQuestion);

      const unsubTimer = wsService.on(`/topic/room/${roomId}/timer`, (data: { timeRemaining: number }) => {
        console.log("Timer update:", data.timeRemaining);
        setTimeRemaining(data.timeRemaining);
      });
      subscriptionsRef.current.push(unsubTimer);

      const unsubResults = wsService.on(`/topic/room/${roomId}/results`, (data: { leaderboard: PlayerScoreMessage[] }) => {
        console.log("Results received:", data);
        setLeaderboard(data.leaderboard);
        setStatus("results");
      });
      subscriptionsRef.current.push(unsubResults);

      const unsubGameOver = wsService.on(`/topic/room/${roomId}/game-over`, (data: { leaderboard: PlayerScoreMessage[] }) => {
        console.log("Game over received:", data);
        setLeaderboard(data.leaderboard);
        setStatus("finished");
      });
      subscriptionsRef.current.push(unsubGameOver);

      const unsubError = wsService.on(`/topic/room/${roomId}/errors`, (data: string) => {
        setError(data);
      });
      subscriptionsRef.current.push(unsubError);

      if (user) {
        const unsubPlayer = wsService.on(`/topic/room/${roomId}/player/${user.id}`, (data: AnswerResultMessage) => {
          setAnswerResult(data);
        });
        subscriptionsRef.current.push(unsubPlayer);
      }

      setStatus("waiting");
      
      const roomData = await multiplayerApi.getRoom(roomId);
      if (roomData.data.status === "STARTED") {
        setStatus("playing");
      } else if (roomData.data.status === "FINISHED") {
        setStatus("finished");
      }
    } catch (err: any) {
      console.error("WebSocket connection error:", err);
      setError(err.message || "Failed to connect");
      setStatus("waiting");
    }
  }, [roomId, user, refreshRoom]);

  const disconnect = useCallback(() => {
    subscriptionsRef.current.forEach((unsubscribe) => unsubscribe());
    subscriptionsRef.current = [];
    wsService.disconnect();
    setIsConnected(false);
    setQuestion(null);
    setLeaderboard([]);
    setAnswerResult(null);
  }, []);

  const sendAnswer = useCallback((answer: string) => {
    if (!user) return;
    wsService.sendAnswer(user.id, answer);
  }, [user]);

  const startGame = useCallback(() => {
    if (!user) return;
    wsService.sendStartGame(user.id);
  }, [user]);

  const nextQuestion = useCallback(() => {
    if (!user) return;
    wsService.sendNextQuestion(user.id);
  }, [user]);

  const syncQuestion = useCallback((questionData: QuestionMessage) => {
    console.log("Syncing question from REST API:", questionData.questionIndex);
    setQuestion(questionData);
    setTimeRemaining(questionData.timeLimit);
    setStatus("playing");
  }, []);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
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
    startGame,
    nextQuestion,
    refreshRoom,
    syncQuestion,
  };
}
