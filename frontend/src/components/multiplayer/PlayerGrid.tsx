import { motion, AnimatePresence } from "framer-motion";
import { Crown, User } from "lucide-react";
import { PlayerDTO } from "@/lib/api/multiplayer";
import { cn } from "@/lib/utils";

interface PlayerGridProps {
  players: PlayerDTO[];
  hostId: number;
  maxPlayers?: number;
}

const AVATAR_COLORS = [
  "from-red-500 to-orange-500",
  "from-orange-500 to-yellow-500",
  "from-yellow-500 to-green-500",
  "from-green-500 to-teal-500",
  "from-teal-500 to-blue-500",
  "from-blue-500 to-indigo-500",
  "from-indigo-500 to-purple-500",
  "from-purple-500 to-pink-500",
];

function getAvatarColor(index: number) {
  return AVATAR_COLORS[index % AVATAR_COLORS.length];
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function PlayerGrid({ players, hostId, maxPlayers = 50 }: PlayerGridProps) {
  const gridCols = maxPlayers <= 10 ? 5 : maxPlayers <= 25 ? 8 : 10;

  return (
    <div className="w-full">
      <div
        className="grid gap-3"
        style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
      >
        <AnimatePresence mode="popLayout">
          {players.map((player, index) => (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className={cn(
                "relative flex flex-col items-center gap-1 p-2 rounded-xl",
                "bg-secondary/30 backdrop-blur-sm"
              )}
            >
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm",
                  "bg-gradient-to-br shadow-lg",
                  getAvatarColor(index)
                )}
              >
                {getInitials(player.name)}
              </div>
              <span className="text-xs text-center truncate max-w-full">
                {player.name}
              </span>
              {player.id === hostId && (
                <Crown
                  size={12}
                  className="absolute -top-1 -right-1 text-yellow-500"
                />
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {Array.from({ length: Math.max(0, maxPlayers - players.length) }).map(
          (_, index) => (
            <div
              key={`empty-${index}`}
              className="flex items-center justify-center p-2 rounded-xl bg-muted/20"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-muted-foreground/30" />
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
