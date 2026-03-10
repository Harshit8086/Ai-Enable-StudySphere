import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Medal, Crown } from "lucide-react";
import { PlayerScoreMessage } from "@/lib/api/multiplayer";
import { cn } from "@/lib/utils";

interface LiveLeaderboardProps {
  players: PlayerScoreMessage[];
  currentPlayerId?: number;
  maxVisible?: number;
}

const RankIcon = ({ rank }: { rank: number }) => {
  if (rank === 1) return <Trophy className="w-4 h-4 text-yellow-400" />;
  if (rank === 2) return <Medal className="w-4 h-4 text-gray-300" />;
  if (rank === 3) return <Medal className="w-4 h-4 text-amber-600" />;
  return <span className="text-sm font-medium text-muted-foreground">{rank}</span>;
};

export function LiveLeaderboard({
  players,
  currentPlayerId,
  maxVisible = 10,
}: LiveLeaderboardProps) {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const visiblePlayers = sortedPlayers.slice(0, maxVisible);

  return (
    <div className="glass-strong rounded-2xl p-4 border border-border/50">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="w-5 h-5 text-yellow-400" />
        <h3 className="font-semibold">Leaderboard</h3>
      </div>

      <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
        <AnimatePresence mode="popLayout">
          {visiblePlayers.map((player, index) => {
            const rank = index + 1;
            const isCurrentPlayer = player.playerId === currentPlayerId;

            return (
              <motion.div
                key={player.playerId}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-xl transition-all",
                  isCurrentPlayer
                    ? "bg-primary/20 border border-primary/50"
                    : "bg-secondary/30 hover:bg-secondary/50",
                  rank <= 3 && "bg-gradient-to-r from-primary/10 to-transparent"
                )}
              >
                <div className="w-8 flex justify-center">
                  <RankIcon rank={rank} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">{player.playerName}</span>
                    {rank === 1 && <Crown className="w-3 h-3 text-yellow-400" />}
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-bold text-primary">{player.score}</div>
                  <div className="text-xs text-muted-foreground">
                    {player.correctAnswers} correct
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {players.length > maxVisible && (
          <div className="text-center text-sm text-muted-foreground py-2">
            +{players.length - maxVisible} more players
          </div>
        )}
      </div>

      {currentPlayerId && (
        <div className="mt-4 pt-4 border-t border-border">
          {(() => {
            const myRank = sortedPlayers.findIndex(
              (p) => p.playerId === currentPlayerId
            );
            const myPlayer = sortedPlayers[myRank];
            if (!myPlayer) return null;

            return (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  Your rank: <span className="font-bold text-primary">#{myRank + 1}</span>
                </span>
                <span className="font-bold">{myPlayer.score} pts</span>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
