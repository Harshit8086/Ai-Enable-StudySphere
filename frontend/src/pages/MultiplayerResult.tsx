import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { ResultCard } from "@/components/multiplayer";
import { multiplayerApi, wsService, PlayerScoreMessage } from "@/lib/api/multiplayer";
import { useAuth } from "@/context/AuthContext";
import confetti from "canvas-confetti";

export default function MultiplayerResult() {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState<PlayerScoreMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [xpEarned, setXpEarned] = useState(0);
  const hasReceivedData = useRef(false);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchResultsFromApi = async () => {
    try {
      const roomRes = await multiplayerApi.getRoom(roomId);
      console.log("API Room response:", roomRes.data);
      
      if (roomRes.data && roomRes.data.status === "FINISHED") {
        const sorted = [...(roomRes.data.players || [])]
          .sort((a, b) => b.score - a.score)
          .map((p) => ({
            playerId: p.id,
            playerName: p.name,
            score: p.score || 0,
            correctAnswers: p.correctAnswers || 0,
            answered: true,
          }));
        setLeaderboard(sorted);
        
        const myPlayer = sorted.find(p => p.playerId === user?.id);
        if (myPlayer) {
          setXpEarned((myPlayer.score * 2) + (myPlayer.correctAnswers * 5));
        }
        
        hasReceivedData.current = true;
        setLoading(false);
        return true;
      } else if (roomRes.data && roomRes.data.players && roomRes.data.players.length > 0) {
        const sorted = [...(roomRes.data.players || [])]
          .sort((a, b) => b.score - a.score)
          .map((p) => ({
            playerId: p.id,
            playerName: p.name,
            score: p.score || 0,
            correctAnswers: p.correctAnswers || 0,
            answered: true,
          }));
        setLeaderboard(sorted);
        const myPlayer = sorted.find(p => p.playerId === user?.id);
        if (myPlayer) {
          setXpEarned((myPlayer.score * 2) + (myPlayer.correctAnswers * 5));
        }
        hasReceivedData.current = true;
        setLoading(false);
        return true;
      }
    } catch (e) {
      console.error("Error fetching results from API:", e);
    }
    return false;
  };

  useEffect(() => {
    if (!roomId || !user) return;

    const connectAndWaitForResults = async () => {
      try {
        // Set up polling fallback in case WebSocket message is missed
        pollIntervalRef.current = setInterval(async () => {
          if (!hasReceivedData.current) {
            await fetchResultsFromApi();
          }
        }, 2000);
        
        // Try immediately first
        await fetchResultsFromApi();
        
        // Timeout fallback - show results after 10 seconds even if no data
        setTimeout(() => {
          if (!hasReceivedData.current) {
            console.log("Timeout reached, forcing results display");
            setLoading(false);
          }
        }, 10000);
        
        await wsService.connect(roomId);
        
        wsService.on(`/topic/room/${roomId}/game-over`, (data: any) => {
          console.log("Received game-over data:", data);
          if (data.leaderboard && !hasReceivedData.current) {
            hasReceivedData.current = true;
            setLeaderboard(data.leaderboard || []);
            
            const myPlayer = (data.leaderboard || []).find((p: PlayerScoreMessage) => p.playerId === user.id);
            if (myPlayer) {
              setXpEarned((myPlayer.score * 2) + (myPlayer.correctAnswers * 5));
            }
            
            setLoading(false);
            confetti({
              particleCount: 150,
              spread: 70,
              origin: { y: 0.6 },
            });
            
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
            }
          }
        });

        // Also listen to results message as fallback
        wsService.on(`/topic/room/${roomId}/results`, (data: any) => {
          console.log("Received results data:", data);
          if (data.leaderboard && !hasReceivedData.current) {
            hasReceivedData.current = true;
            setLeaderboard(data.leaderboard || []);
            setLoading(false);
            
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current);
            }
          }
        });

        // Try API fallback immediately
        const apiSuccess = await fetchResultsFromApi();
        if (!apiSuccess) {
          // If API didn't have results yet, wait a bit and try again
          await new Promise(resolve => setTimeout(resolve, 3000));
          if (!hasReceivedData.current) {
            await fetchResultsFromApi();
          }
        }
      } catch (e) {
        console.error("Error fetching results:", e);
        navigate("/multiplayer");
      }
    };

    connectAndWaitForResults();

    return () => {
      wsService.disconnect();
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [roomId, user, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1220] flex flex-col items-center justify-center gap-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <Loader2 className="w-10 h-10 text-cyan-400" />
        </motion.div>
        <p className="text-white/60">Loading results...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1220]">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <ResultCard
          players={leaderboard}
          currentPlayerId={user?.id || 0}
          xpEarned={xpEarned}
          onPlayAgain={() => navigate("/multiplayer")}
        />
      </motion.div>
    </div>
  );
}
