import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  multiplayerApi,
  wsService,
  RoomResponse,
  PlayerScoreMessage,
  QuestionMessage,
  AnswerResultMessage,
  CreateRoomRequest,
} from "@/lib/api/multiplayer";

interface MultiplayerState {
  room: RoomResponse | null;
  isHost: boolean;
  currentQuestion: QuestionMessage | null;
  timeRemaining: number;
  leaderboard: PlayerScoreMessage[];
  myAnswerResult: AnswerResultMessage | null;
  isConnected: boolean;
  gameStatus: "waiting" | "playing" | "results" | "finished";
}

interface MultiplayerContextType extends MultiplayerState {
  createRoom: (data: CreateRoomRequest) => Promise<string>;
  joinRoom: (roomId: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  startGame: () => void;
  submitAnswer: (answer: string) => void;
  nextQuestion: () => void;
  refreshRoom: () => Promise<void>;
}

const MultiplayerContext = createContext<MultiplayerContextType | null>(null);

export const MultiplayerProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [room, setRoom] = useState<RoomResponse | null>(null);
  const [isHost, setIsHost] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<QuestionMessage | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(30);
  const [leaderboard, setLeaderboard] = useState<PlayerScoreMessage[]>([]);
  const [myAnswerResult, setMyAnswerResult] = useState<AnswerResultMessage | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [gameStatus, setGameStatus] = useState<"waiting" | "playing" | "results" | "finished">("waiting");

  const createRoom = useCallback(async (data: CreateRoomRequest): Promise<string> => {
    const response = await multiplayerApi.createRoom(data);
    setRoom(response.data);
    setIsHost(true);
    return response.data.roomId;
  }, []);

  const joinRoom = useCallback(async (roomId: string): Promise<void> => {
    const response = await multiplayerApi.joinRoom(roomId);
    setRoom(response.data);
    setIsHost(response.data.hostId === user?.id);
  }, [user]);

  const leaveRoom = useCallback(async (): Promise<void> => {
    if (room) {
      try {
        await multiplayerApi.leaveRoom(room.roomId);
      } catch (e) {
        console.error("Error leaving room:", e);
      }
    }
    wsService.disconnect();
    setRoom(null);
    setCurrentQuestion(null);
    setLeaderboard([]);
    setMyAnswerResult(null);
    setGameStatus("waiting");
    setIsConnected(false);
  }, [room]);

  const connectWebSocket = useCallback(async (roomId: string) => {
    try {
      await wsService.connect(roomId);
      setIsConnected(true);
    } catch (error) {
      console.error("WebSocket connection error:", error);
      setIsConnected(false);
      return;
    }

    wsService.on(`/topic/room/${roomId}`, (data: any) => {
      if (data.status) {
        setRoom((prev) => prev ? { ...prev, ...data } : null);
        if (data.status === "STARTED") {
          setGameStatus("playing");
        } else if (data.status === "FINISHED") {
          setGameStatus("finished");
        }
      }
    });

    wsService.on(`/topic/room/${roomId}/question`, (data: QuestionMessage) => {
      setCurrentQuestion(data);
      setTimeRemaining(data.timeLimit);
      setMyAnswerResult(null);
      setGameStatus("playing");
    });

    wsService.on(`/topic/room/${roomId}/timer`, (data: { timeRemaining: number }) => {
      setTimeRemaining(data.timeRemaining);
    });

    wsService.on(`/topic/room/${roomId}/results`, (data: { leaderboard: PlayerScoreMessage[] }) => {
      setLeaderboard(data.leaderboard);
      setGameStatus("results");
    });

    wsService.on(`/topic/room/${roomId}/game-over`, (data: { leaderboard: PlayerScoreMessage[] }) => {
      setLeaderboard(data.leaderboard);
      setGameStatus("finished");
    });

    wsService.on(`/topic/room/${roomId}/player/${user?.id}`, (data: AnswerResultMessage) => {
      setMyAnswerResult(data);
    });
  }, [user]);

  const startGame = useCallback(() => {
    if (user) {
      wsService.sendStartGame(user.id);
    }
  }, [user]);

  const submitAnswer = useCallback((answer: string) => {
    if (user) {
      wsService.sendAnswer(user.id, answer);
    }
  }, [user]);

  const nextQuestion = useCallback(() => {
    if (user) {
      wsService.sendNextQuestion(user.id);
    }
  }, [user]);

  const refreshRoom = useCallback(async () => {
    if (room) {
      try {
        const response = await multiplayerApi.getRoom(room.roomId);
        setRoom(response.data);
      } catch (e) {
        console.error("Error refreshing room:", e);
      }
    }
  }, [room]);

  return (
    <MultiplayerContext.Provider
      value={{
        room,
        isHost,
        currentQuestion,
        timeRemaining,
        leaderboard,
        myAnswerResult,
        isConnected,
        gameStatus,
        createRoom,
        joinRoom,
        leaveRoom,
        startGame,
        submitAnswer,
        nextQuestion,
        refreshRoom,
      }}
    >
      {children}
    </MultiplayerContext.Provider>
  );
};

export const useMultiplayer = () => {
  const context = useContext(MultiplayerContext);
  if (!context) {
    throw new Error("useMultiplayer must be used within a MultiplayerProvider");
  }
  return context;
};
