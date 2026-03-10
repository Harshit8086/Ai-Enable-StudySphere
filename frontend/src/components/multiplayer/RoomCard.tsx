import { motion } from "framer-motion";
import { Users, Crown, Lock } from "lucide-react";
import { RoomResponse } from "@/lib/api/multiplayer";
import { cn } from "@/lib/utils";

interface RoomCardProps {
  room: RoomResponse;
  onJoin: (roomId: string) => void;
  isJoining?: boolean;
}

export function RoomCard({ room, onJoin, isJoining }: RoomCardProps) {
  const isFull = room.currentPlayers >= room.maxPlayers;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className={cn(
        "glass-strong rounded-2xl p-5 border border-border/50 overflow-hidden relative",
        "before:absolute before:inset-0 before:bg-gradient-to-br before:from-primary/5 before:to-transparent",
        "before:pointer-events-none"
      )}
    >
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="font-semibold text-lg">{room.subjectName}</h3>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Crown size={14} className="text-yellow-500" />
              {room.hostName}
            </p>
          </div>
          <div className={cn(
            "px-3 py-1 rounded-full text-xs font-medium",
            room.difficulty === "EASY" && "bg-green-500/20 text-green-400",
            room.difficulty === "MEDIUM" && "bg-yellow-500/20 text-yellow-400",
            room.difficulty === "HARD" && "bg-red-500/20 text-red-400"
          )}>
            {room.difficulty}
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
          <span className="flex items-center gap-1">
            <Users size={16} />
            {room.currentPlayers}/{room.maxPlayers}
          </span>
          <span>{room.numberOfQuestions} questions</span>
        </div>

        <button
          onClick={() => onJoin(room.roomId)}
          disabled={isFull || isJoining}
          className={cn(
            "w-full py-2.5 rounded-xl font-medium transition-all",
            isFull
              ? "bg-muted text-muted-foreground cursor-not-allowed"
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          {isFull ? (
            <span className="flex items-center justify-center gap-2">
              <Lock size={16} />
              Room Full
            </span>
          ) : isJoining ? (
            "Joining..."
          ) : (
            "Join Room"
          )}
        </button>
      </div>
    </motion.div>
  );
}
