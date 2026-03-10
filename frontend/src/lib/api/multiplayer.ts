import { Client, IMessage, StompSubscription } from "@stomp/stompjs";
import { BehaviorSubject, Observable } from "rxjs";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8080/ws";

export interface CreateRoomRequest {
  subjectId: number;
  topicIds: number[];
  difficulty: string;
  numberOfQuestions: number;
}

export interface PlayerDTO {
  id: number;
  name: string;
  score: number;
  correctAnswers: number;
}

export interface RoomResponse {
  roomId: string;
  hostId: number;
  hostName: string;
  subjectName: string;
  difficulty: string;
  numberOfQuestions: number;
  maxPlayers: number;
  currentPlayers: number;
  status: "WAITING" | "STARTED" | "FINISHED";
  questionsReady: boolean;
  players: PlayerDTO[];
}

export interface QuestionMessage {
  roomId: string;
  questionIndex: number;
  totalQuestions: number;
  questionText: string;
  options: string[];
  timeLimit: number;
  marks: number;
}

export interface GameStateMessage {
  roomId: string;
  status: string;
  currentQuestionIndex: number;
  totalQuestions: number;
  leaderboard: PlayerScoreMessage[];
  timeRemaining: number;
  canSubmit: boolean;
}

export interface PlayerScoreMessage {
  playerId: number;
  playerName: string;
  score: number;
  correctAnswers: number;
  answered: boolean;
}

export interface AnswerResultMessage {
  roomId: string;
  correct: boolean;
  correctAnswer: string;
  pointsEarned: number;
  totalScore: number;
}

export interface TimerMessage {
  roomId: string;
  timeRemaining: number;
}

export interface RoomMessage {
  roomId: string;
  message: string;
  type: string;
}

export interface JoinRoomRequest {
  roomId: string;
}

export interface JoinRoomRequest {
  roomId: string;
}

import api from "./client";

export const multiplayerApi = {
  createRoom: (data: CreateRoomRequest) => api.post<RoomResponse>("/multiplayer/create-room", data),
  joinRoom: (roomId: string) => api.post<RoomResponse>("/multiplayer/join-room", { roomId }),
  leaveRoom: (roomId: string) => api.post<void>("/multiplayer/leave-room", { roomId }),
  getRoom: (roomId: string) => api.get<RoomResponse>(`/multiplayer/room/${roomId}`),
  getGameState: (roomId: string) => api.get<any>(`/multiplayer/room/${roomId}/state`),
  getWaitingRooms: () => api.get<RoomResponse[]>("/multiplayer/waiting-rooms"),
};

type MessageHandler = (data: any) => void;

class WebSocketService {
  private client: Client | null = null;
  private subscriptions: Map<string, StompSubscription> = new Map();
  private roomId: string = "";
  private isConnected$ = new BehaviorSubject<boolean>(false);
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private messageHandlers: Map<string, Set<MessageHandler>> = new Map();
  private token: string = "";

  constructor() {
    this.token = localStorage.getItem("studysphere_token") || "";
  }

  get connectionStatus$(): Observable<boolean> {
    return this.isConnected$.asObservable();
  }

  isConnected(): boolean {
    return this.isConnected$.value;
  }

  async connect(roomId: string): Promise<void> {
    // If already connected to the same room, just resolve
    if (this.client && this.client.connected && this.roomId === roomId) {
      console.log("WebSocket already connected to this room");
      return Promise.resolve();
    }
    
    // If connected to different room, disconnect first
    if (this.client && this.client.connected) {
      console.log("Disconnecting from previous room");
      this.disconnect();
    }
    
    this.roomId = roomId;
    this.token = localStorage.getItem("studysphere_token") || "";

    return new Promise((resolve, reject) => {
      this.client = new Client({
        webSocketFactory: () => {
          return new WebSocket(WS_URL);
        },
        reconnectDelay: 3000,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        connectHeaders: {
          Authorization: `Bearer ${this.token}`,
        },
        onConnect: () => {
          console.log("WebSocket connected, STOMP session ready");
          this.reconnectAttempts = 0;
          this.isConnected$.next(true);
          this.subscribeToRoomTopics();
          resolve();
        },
        onDisconnect: () => {
          console.log("WebSocket disconnected");
          this.isConnected$.next(false);
        },
        onStompError: (frame) => {
          console.error("STOMP error:", frame);
          reject(new Error(frame.headers?.message || "STOMP error"));
        },
        onWebSocketError: (event) => {
          console.error("WebSocket error:", event);
          this.isConnected$.next(false);
          reject(event);
        },
        onWebSocketClose: () => {
          console.log("WebSocket closed");
          this.isConnected$.next(false);
        },
      });

      this.client.activate();
    });
  }

  private subscribeToRoomTopics() {
    if (!this.client || !this.roomId) return;

    this.subscribe(`/topic/room/${this.roomId}`, (message: IMessage) => {
      const data = JSON.parse(message.body);
      this.emit(`/topic/room/${this.roomId}`, data);
    });

    this.subscribe(`/topic/room/${this.roomId}/question`, (message: IMessage) => {
      const data = JSON.parse(message.body);
      this.emit(`/topic/room/${this.roomId}/question`, data);
    });

    this.subscribe(`/topic/room/${this.roomId}/timer`, (message: IMessage) => {
      const data = JSON.parse(message.body);
      this.emit(`/topic/room/${this.roomId}/timer`, data);
    });

    this.subscribe(`/topic/room/${this.roomId}/results`, (message: IMessage) => {
      const data = JSON.parse(message.body);
      this.emit(`/topic/room/${this.roomId}/results`, data);
    });

    this.subscribe(`/topic/room/${this.roomId}/game-over`, (message: IMessage) => {
      const data = JSON.parse(message.body);
      this.emit(`/topic/room/${this.roomId}/game-over`, data);
    });

    this.subscribe(`/topic/room/${this.roomId}/errors`, (message: IMessage) => {
      const data = message.body;
      this.emit(`/topic/room/${this.roomId}/errors`, data);
    });
  }

  private subscribe(destination: string, callback: (message: IMessage) => void): void {
    if (!this.client) return;

    const subscription = this.client.subscribe(destination, callback);
    this.subscriptions.set(destination, subscription);
  }

  private emit(destination: string, data: any) {
    const handlers = this.messageHandlers.get(destination);
    if (handlers) {
      handlers.forEach((handler) => handler(data));
    }
  }

  on<T>(destination: string, handler: MessageHandler): () => void {
    if (!this.messageHandlers.has(destination)) {
      this.messageHandlers.set(destination, new Set());
    }
    this.messageHandlers.get(destination)!.add(handler);

    return () => {
      const handlers = this.messageHandlers.get(destination);
      if (handlers) {
        handlers.delete(handler);
      }
    };
  }

  send<T>(destination: string, body: T): void {
    if (!this.client) {
      console.warn("WebSocket client not initialized");
      return;
    }
    
    const connected = this.client.connected;
    console.log("Sending message, client connected:", connected);
    
    if (!connected) {
      console.warn("WebSocket not connected");
      return;
    }

    this.client.publish({
      destination: `/app${destination}`,
      body: JSON.stringify(body),
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
    });
  }

  sendStartGame(userId: number): void {
    this.send(`/room/${this.roomId}/start`, { userId });
  }

  sendAnswer(userId: number, answer: string): void {
    this.send(`/room/${this.roomId}/submit-answer`, { userId, answer });
  }

  sendNextQuestion(userId: number): void {
    this.send(`/room/${this.roomId}/next-question`, { userId });
  }

  disconnect(): void {
    this.subscriptions.forEach((subscription) => {
      subscription.unsubscribe();
    });
    this.subscriptions.clear();
    this.messageHandlers.clear();

    if (this.client) {
      this.client.deactivate();
      this.client = null;
    }

    this.isConnected$.next(false);
    this.roomId = "";
  }
}

export const wsService = new WebSocketService();
