import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Medal, Crown, Zap, ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { PlayerScoreMessage } from "@/lib/api/multiplayer";
import { useNavigate } from "react-router-dom";

interface ResultCardProps {
  players: PlayerScoreMessage[];
  currentPlayerId: number;
  xpEarned?: number;
  onPlayAgain?: () => void;
}

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
  delay: number;
}

interface PlayerRowProps {
  player: PlayerScoreMessage;
  rank: number;
  isCurrentUser: boolean;
  delay: number;
}

const AnimatedNumber = ({ value, color }: { value: number; color: string }) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = value;
    const duration = 1500;
    const increment = end / (duration / 16);

    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setDisplayValue(end);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(start));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <span className={`text-3xl font-bold ${color}`}>
      {displayValue}
    </span>
  );
};

const StatCard = ({ label, value, icon, color, delay }: StatCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.5, type: "spring" }}
      whileHover={{ scale: 1.05 }}
      className="bg-[#111827] rounded-xl p-6 text-center border border-white/5 hover:border-white/30 hover:shadow-[0_0_30px_rgba(59,130,246,0.2)] transition-all duration-300"
    >
      <div className="flex justify-center mb-3 text-white/60">
        {icon}
      </div>
      <AnimatedNumber value={value} color={color} />
      <div className="text-sm text-white/50 mt-2 font-medium">{label}</div>
    </motion.div>
  );
};

const PlayerRow = ({ player, rank, isCurrentUser, delay }: PlayerRowProps) => {
  const getRankIcon = () => {
    if (rank === 1) return <Trophy className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-300" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-amber-600" />;
    return <span className="text-sm font-bold text-white/40">{rank}</span>;
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay, duration: 0.3 }}
      whileHover={{ scale: 1.02, x: 5 }}
      className={`
        flex items-center gap-4 p-4 rounded-full transition-all duration-300 cursor-pointer
        ${isCurrentUser 
          ? "bg-gradient-to-r from-cyan-500/20 to-teal-500/20 border border-cyan-500/50 shadow-[0_0_20px_rgba(6,182,212,0.3)]" 
          : "bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20"
        }
      `}
    >
      <div className="w-10 flex justify-center">
        {getRankIcon()}
      </div>
      <div className="flex-1 font-medium text-white truncate">
        {player.playerName}
        {isCurrentUser && (
          <span className="ml-2 text-xs text-cyan-400">(You)</span>
        )}
      </div>
      <div className="font-bold text-white/80">
        {player.score}
      </div>
    </motion.div>
  );
};

const FloatingParticles = () => {
  const particles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 4 + 2,
    duration: Math.random() * 10 + 10,
    delay: Math.random() * 5,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {particles.map((particle) => (
        <motion.div
          key={particle.id}
          className="absolute rounded-full bg-gradient-to-r from-cyan-400/30 to-blue-500/30"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
          }}
          animate={{
            y: [0, -100],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: particle.duration,
            repeat: Infinity,
            delay: particle.delay,
          }}
        />
      ))}
    </div>
  );
};

const GridBackground = () => (
  <div className="absolute inset-0 opacity-20">
    <div 
      className="w-full h-full"
      style={{
        backgroundImage: `
          linear-gradient(rgba(59, 130, 246, 0.1) 1px, transparent 1px),
          linear-gradient(90deg, rgba(59, 130, 246, 0.1) 1px, transparent 1px)
        `,
        backgroundSize: '50px 50px',
      }}
    />
  </div>
);

export function ResultCard({
  players,
  currentPlayerId,
  xpEarned = 0,
  onPlayAgain,
}: ResultCardProps) {
  const navigate = useNavigate();
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const myRank = sortedPlayers.findIndex((p) => p.playerId === currentPlayerId) + 1;
  const myPlayer = sortedPlayers.find((p) => p.playerId === currentPlayerId);
  const isWinner = myRank === 1;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 md:p-8 relative overflow-hidden bg-[#0B1220]">
      {/* Background Effects */}
      <GridBackground />
      <FloatingParticles />
      
      {/* Radial Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-radial from-blue-600/20 via-cyan-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />
      
      {/* Main Card */}
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, type: "spring", stiffness: 100 }}
        className="relative w-full max-w-2xl"
      >
        <div className="
          bg-gradient-to-b from-[#111827] to-[#0B1220] 
          border border-white/10 
          rounded-3xl 
          shadow-2xl 
          backdrop-blur-md 
          p-6 md:p-10
          relative overflow-hidden
        ">
          {/* Glow effect under card */}
          <div className="absolute -bottom-20 left-1/2 -translate-x-1/2 w-3/4 h-20 bg-cyan-500/20 blur-3xl pointer-events-none" />

          {/* Header Section */}
          <div className="flex justify-between items-start mb-8">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
            >
              <Trophy className="w-12 h-12 text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]" />
            </motion.div>
            
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.4, type: "spring" }}
            >
              <Crown className="w-10 h-10 text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]" />
            </motion.div>
          </div>

          {/* Title Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-center mb-8"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-2">
              <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent">
                Champion!
              </span>
            </h2>
            <p className="text-white/60 text-lg">You're the quiz master!</p>
          </motion.div>

          {/* Stats Section */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <StatCard
              label="Score"
              value={myPlayer?.score || 0}
              icon={<Zap className="w-5 h-5" />}
              color="text-blue-400"
              delay={0.3}
            />
            <StatCard
              label="Correct"
              value={myPlayer?.correctAnswers || 0}
              icon={<Medal className="w-5 h-5" />}
              color="text-green-400"
              delay={0.4}
            />
            <StatCard
              label="XP Earned"
              value={xpEarned}
              icon={<Sparkles className="w-5 h-5" />}
              color="text-yellow-400"
              delay={0.5}
            />
          </div>

          {/* Top Players Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mb-8"
          >
            <h3 className="text-sm font-semibold text-white/40 uppercase tracking-wider mb-4">
              Top Players
            </h3>
            <div className="space-y-3">
              <AnimatePresence>
                {sortedPlayers.slice(0, 5).map((player, index) => (
                  <PlayerRow
                    key={player.playerId}
                    player={player}
                    rank={index + 1}
                    isCurrentUser={player.playerId === currentPlayerId}
                    delay={0.7 + index * 0.1}
                  />
                ))}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="flex flex-col sm:flex-row gap-4"
          >
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onPlayAgain}
              className="
                flex-1 flex items-center justify-center gap-2
                px-6 py-4 rounded-xl
                border border-white/20 text-white/80
                hover:bg-white/5 hover:border-white/40 hover:shadow-[0_0_20px_rgba(59,130,246,0.2)]
                transition-all duration-300
                font-medium
              "
            >
              <RotateCcw className="w-5 h-5" />
              Play Again
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate("/dashboard")}
              className="
                flex-1 flex items-center justify-center gap-2
                px-6 py-4 rounded-xl
                bg-gradient-to-r from-cyan-500 to-blue-600
                text-white font-medium
                transition-all duration-300
                hover:shadow-[0_0_30px_rgba(34,211,238,0.3)]
                shadow-lg
              "
            >
              Dashboard
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
