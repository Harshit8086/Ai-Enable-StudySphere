import { motion } from "framer-motion";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

interface TimerBarProps {
  timeRemaining: number;
  totalTime: number;
  size?: "sm" | "md" | "lg";
}

export function TimerBar({ timeRemaining, totalTime, size = "md" }: TimerBarProps) {
  const percentage = (timeRemaining / totalTime) * 100;
  const isLow = timeRemaining <= 10;
  const isCritical = timeRemaining <= 5;

  const sizes = {
    sm: "h-2",
    md: "h-3",
    lg: "h-4",
  };

  const iconSizes = {
    sm: 16,
    md: 20,
    lg: 24,
  };

  return (
    <div className="flex items-center gap-3">
      <div className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors",
        isCritical && "bg-red-500/20 text-red-400 animate-pulse",
        isLow && !isCritical && "bg-yellow-500/20 text-yellow-400",
        !isLow && "bg-secondary text-muted-foreground"
      )}>
        <Clock size={iconSizes[size]} />
        <span className={cn(
          "font-mono font-bold tabular-nums",
          size === "sm" && "text-sm",
          size === "md" && "text-base",
          size === "lg" && "text-lg"
        )}>
          {timeRemaining}
        </span>
      </div>

      <div className={cn("flex-1 rounded-full overflow-hidden", sizes[size])}>
        <motion.div
          className={cn(
            "h-full rounded-full transition-colors",
            isCritical && "bg-red-500",
            isLow && !isCritical && "bg-yellow-500",
            !isLow && "bg-primary"
          )}
          initial={false}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.3, ease: "linear" }}
        />
      </div>
    </div>
  );
}
