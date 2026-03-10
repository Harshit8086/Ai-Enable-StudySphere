import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import confetti from "canvas-confetti";
import MultiplayerLobby3D from "@/components/multiplayer/MultiplayerLobby3D";
import { multiplayerApi } from "@/lib/api/multiplayer";
import { wsService } from "@/lib/api/multiplayer";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

export default function RoomWaiting() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [room, setRoom] = useState<any>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);

  const fetchRoom = useCallback(async () => {
    if (!roomId) return;
    try {
      const res = await multiplayerApi.getRoom(roomId);
      console.log("Room data:", res.data);
      setRoom(res.data);
      
      if (res.data.status === "STARTED") {
        navigate(`/multiplayer/game/${roomId}`);
      }
    } catch (e) {
      console.error("Error fetching room:", e);
      toast.error("Room not found");
      navigate("/multiplayer");
    }
  }, [roomId, navigate]);

  useEffect(() => {
    fetchRoom();
    
    const interval = setInterval(fetchRoom, 3000);
    return () => clearInterval(interval);
  }, [fetchRoom]);

  useEffect(() => {
    if (roomId && user) {
      console.log("Connecting to WebSocket for room:", roomId);
      wsService.connect(
        roomId,
        () => {
          setIsConnected(true);
          console.log("WS connected in waiting room");
          
          wsService.on(`/topic/room/${roomId}`, (data: any) => {
            console.log("Received room update:", data);
            if (data.status === "STARTED") {
              confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 },
              });
              // Disconnect before navigating to avoid stale subscriptions
              wsService.disconnect();
              navigate(`/multiplayer/game/${roomId}`);
            } else if (data.players) {
              setRoom((prev: any) => prev ? { ...prev, players: data.players, currentPlayers: data.currentPlayers } : null);
            }
          });
        },
        (e) => {
          console.error("WS error:", e);
          setIsConnected(false);
        }
      );

      return () => {
        // Don't disconnect WebSocket - keep it alive for LiveQuiz
        // wsService.disconnect();
        // setIsConnected(false);
      };
    }
  }, [roomId, user, navigate]);

  const handleStartGame = async () => {
    if (!roomId || !user) return;
    
    if (!wsService.isConnected()) {
      toast.error("WebSocket not connected. Please refresh the page.");
      console.error("WebSocket not connected when trying to start game");
      return;
    }
    
    setIsStarting(true);
    console.log("handleStartGame called, roomId:", roomId, "userId:", user.id);
    console.log("WebSocket connected:", wsService.isConnected());
    try {
      wsService.sendStartGame(user.id);
      console.log("Start game message sent");
    } catch (e) {
      console.error("Failed to start game:", e);
      toast.error("Failed to start game");
    } finally {
      setIsStarting(false);
    }
  };

  const handleLeave = async () => {
    try {
      await multiplayerApi.leaveRoom(roomId!);
    } catch (e) {
      console.error("Error leaving room:", e);
    }
    wsService.disconnect();
    navigate("/multiplayer");
  };

  if (!room) {
    return (
      <div className="w-full h-screen bg-gradient-to-b from-[#0a0a1a] to-[#1a1a3a] flex items-center justify-center">
        <div className="flex items-center gap-2 text-purple-400">
          <div className="w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
          <span>Loading arena...</span>
        </div>
      </div>
    );
  }

  const isHost = room.hostId === user?.id;
  const players = room.players || [];

  return (
    <MultiplayerLobby3D
      players={players}
      hostId={room.hostId}
      currentUserId={user?.id}
      maxPlayers={room.maxPlayers || 50}
      isHost={isHost}
      questionsReady={room.questionsReady}
      isStarting={isStarting}
      onStartGame={handleStartGame}
      onLeave={handleLeave}
      isConnected={isConnected}
      roomCode={room.roomId}
      subjectName={room.subjectName}
      difficulty={room.difficulty}
      numberOfQuestions={room.numberOfQuestions}
    />
  );
}
