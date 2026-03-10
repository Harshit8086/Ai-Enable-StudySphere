import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Trophy, Flame, Star, Loader2, AlertTriangle } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { achievementsApi, UserStats, AchievementDefinition } from "@/lib/api/achievements";

interface AchievementData {
  stats: UserStats | null;
  definitions: AchievementDefinition[];
  earnedTitles: Set<string>;
}

export default function AchievementsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AchievementData>({
    stats: null,
    definitions: [],
    earnedTitles: new Set(),
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [statsRes, definitionsRes, achievementsRes] = await Promise.allSettled([
          achievementsApi.getUserStats(),
          achievementsApi.getAchievementDefinitions(),
          achievementsApi.getUserAchievements(),
        ]);

        const stats = statsRes.status === "fulfilled" ? statsRes.value.data : null;
        const definitions = definitionsRes.status === "fulfilled" ? definitionsRes.value.data : [];
        const achievements = achievementsRes.status === "fulfilled" ? achievementsRes.value.data : { achievements: [] };

        const earnedTitles = new Set<string>(
          achievements.achievements.map((a) => a.name)
        );

        setData({
          stats,
          definitions,
          earnedTitles,
        });
      } catch (err) {
        setError("Failed to load achievements data");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const xpProgress = useMemo(() => {
    if (!data.stats) return 0;
    const { xpProgress, xpToNextLevel } = data.stats;
    if (xpToNextLevel === 0) return 100;
    return (xpProgress / xpToNextLevel) * 100;
  }, [data.stats]);

  const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const streakCount = data.stats?.streakCount || 0;

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
          <AlertTriangle className="w-12 h-12 text-destructive" />
          <p className="text-muted-foreground">{error}</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 px-2 sm:px-4">
        {/* Header */}
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">Achievements</h1>
          <p className="text-muted-foreground text-sm mt-1">Your gamification progress</p>
        </div>

        {/* Level & XP - Responsive */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-strong rounded-xl p-3 sm:p-4 lg:p-6 border border-border/50 glow-cyan"
        >
          <div className="flex items-center gap-3 sm:gap-4 lg:gap-6">
            <div className="w-14 h-14 sm:w-16 lg:w-20 rounded-xl lg:rounded-2xl gradient-primary flex items-center justify-center flex-shrink-0">
              <span className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary-foreground">{data.stats?.level || 1}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Star className="w-4 h-4 sm:w-4 sm:h-4 lg:w-4 lg:h-4 text-primary flex-shrink-0" />
                <span className="font-semibold text-foreground text-sm sm:text-base truncate">Level {data.stats?.level || 1}</span>
              </div>
              <div className="h-2 sm:h-3 rounded-full bg-secondary overflow-hidden mb-1">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${xpProgress}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full rounded-full gradient-primary"
                />
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                {data.stats?.xpPoints?.toLocaleString() || 0} / {((data.stats?.level || 1) * 10 ** 2).toLocaleString()} XP
              </p>
            </div>
          </div>
        </motion.div>

        {/* Streak - Responsive */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-strong rounded-xl p-3 sm:p-4 lg:p-6 border border-border/50"
        >
          <div className="flex items-center gap-2 mb-3 sm:mb-4">
            <Flame className="w-5 h-5 sm:w-5 sm:h-5 lg:w-5 lg:h-5 text-orange-glow flex-shrink-0" />
            <h3 className="font-semibold text-foreground text-sm sm:text-base whitespace-nowrap">
              {streakCount}-Day Streak
            </h3>
          </div>
          <div className="flex gap-1.5 sm:gap-2 lg:gap-3 justify-center overflow-x-auto pb-1">
            {daysOfWeek.map((day, i) => {
              const isEarned = i < streakCount % 7;
              return (
                <div key={day} className="text-center flex-shrink-0">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.05 * i }}
                    className={`w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 rounded-full flex items-center justify-center mb-1 ${isEarned
                      ? "gradient-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                      }`}
                  >
                    {isEarned ? (
                      <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 lg:w-4 lg:h-4" />
                    ) : (
                      <span className="text-[10px] sm:text-xs">{i + 1}</span>
                    )}
                  </motion.div>
                  <span className="text-[10px] sm:text-xs text-muted-foreground">{day}</span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Badges - Responsive Grid */}
        <div>
          <h3 className="font-semibold text-foreground mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">
            <Trophy className="w-4 h-4 sm:w-4 sm:h-4 lg:w-4 lg:h-4 text-primary flex-shrink-0" />
            <span className="whitespace-nowrap">Badges</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3 lg:gap-4">
            {data.definitions.map((badge, i) => {
              const isEarned = data.earnedTitles.has(badge.title);
              return (
                <motion.div
                  key={badge.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.05 * i }}
                  className={`glass-strong rounded-lg sm:rounded-xl p-3 sm:p-4 lg:p-5 border border-border/50 text-center transition-all ${isEarned ? "hover:glow-cyan" : "opacity-50"
                    }`}
                >
                  <div className="text-2xl sm:text-3xl mb-1 sm:mb-2">{badge.icon}</div>
                  <p className="font-medium text-foreground text-xs sm:text-sm truncate">{badge.title}</p>
                  <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 line-clamp-2">{badge.description}</p>
                  {isEarned ? (
                    <span className="inline-block mt-1 sm:mt-2 text-[10px] sm:text-xs text-primary font-medium">Earned</span>
                  ) : (
                    <span className="inline-block mt-1 sm:mt-2 text-[10px] sm:text-xs text-muted-foreground">
                      +{badge.xpReward} XP
                    </span>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
