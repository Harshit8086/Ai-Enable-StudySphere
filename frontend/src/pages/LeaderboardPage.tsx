import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Trophy, Medal, Crown, ChevronLeft, ChevronRight, 
  Search, Filter, Loader2, Target, Flame, Zap
} from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { toast } from "sonner";
import { leaderboardApi, subjectApi, LeaderboardEntry } from "@/lib/api";

const rankIcons: Record<number, React.ReactNode> = {
  1: <Crown className="text-yellow-400" size={32} />,
  2: <Medal className="text-gray-300" size={28} />,
  3: <Medal className="text-amber-600" size={28} />,
};

const rankStyles: Record<number, string> = {
  1: "from-yellow-400/20 to-yellow-500/10 border-yellow-400/50",
  2: "from-gray-300/20 to-gray-400/10 border-gray-300/50",
  3: "from-amber-600/20 to-amber-700/10 border-amber-600/50",
};

export default function LeaderboardPage() {
  const navigate = useNavigate();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [top3, setTop3] = useState<LeaderboardEntry[]>([]);
  const [subjects, setSubjects] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<"global" | "weekly">("global");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [pagination, setPagination] = useState({ page: 0, size: 10, totalPages: 0 });

  useEffect(() => {
    fetchSubjects();
    fetchTop3();
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [pagination.page, timeFilter, subjectFilter]);

  const fetchSubjects = async () => {
    try {
      const res = await subjectApi.getAll();
      setSubjects(res.data);
    } catch (err) {
      console.error("Failed to fetch subjects:", err);
    }
  };

  const fetchTop3 = async () => {
    try {
      const res = await leaderboardApi.getTop3Leaderboard();
      setTop3(res.data);
    } catch (err) {
      console.error("Failed to fetch top 3:", err);
    }
  };

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      let res;
      if (subjectFilter !== "all") {
        res = await leaderboardApi.getSubjectLeaderboard(
          parseInt(subjectFilter),
          pagination.page,
          pagination.size
        );
      } else if (timeFilter === "weekly") {
        res = await leaderboardApi.getWeeklyLeaderboard(pagination.page, pagination.size);
      } else {
        res = await leaderboardApi.getGlobalLeaderboard(pagination.page, pagination.size);
      }
      setLeaderboard(res.data.content || res.data);
      setPagination(prev => ({ ...prev, totalPages: res.data.totalPages || 1 }));
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Failed to load leaderboard");
    } finally {
      setLoading(false);
    }
  };

  const getRankDisplay = (rank: number) => {
    if (rank <= 3) {
      return (
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-primary/5">
          {rankIcons[rank]}
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center w-12 h-12 rounded-full bg-secondary">
        <span className="text-lg font-bold text-muted-foreground">#{rank}</span>
      </div>
    );
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3"
        >
          <div className="p-3 rounded-xl bg-yellow-500/10">
            <Trophy className="text-yellow-400" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold gradient-text">Leaderboard</h1>
            <p className="text-sm text-muted-foreground">See how you rank against other learners</p>
          </div>
        </motion.div>

        {/* Top 3 Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {top3.slice(0, 3).map((user, idx) => (
            <motion.div
              key={user.userId}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
              className={`glass-strong rounded-2xl p-6 border-2 ${rankStyles[idx + 1]} text-center relative overflow-hidden`}
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-current to-transparent opacity-50" />
              {idx === 0 && (
                <div className="absolute -top-2 -right-2">
                  <Crown className="text-yellow-400" size={24} />
                </div>
              )}
              <div className="flex justify-center mb-4">
                <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${['from-yellow-400 to-orange-500', 'from-gray-300 to-gray-400', 'from-amber-600 to-amber-700'][idx]} flex items-center justify-center text-2xl font-bold text-white`}>
                  {user.username.charAt(0).toUpperCase()}
                </div>
              </div>
              <h3 className="font-bold text-lg mb-1">{user.username}</h3>
              <p className="text-3xl font-bold gradient-text mb-2">{user.totalXp.toLocaleString()} XP</p>
              <div className="flex justify-center gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Target size={14} /> {user.averageAccuracy?.toFixed(0) ?? 0}%
                </span>
                <span className="flex items-center gap-1">
                  <Flame size={14} /> {user.streakCount ?? 0}
                </span>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Filters */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-strong rounded-xl p-4 border border-border/50"
        >
          <div className="flex flex-wrap gap-4 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder="Search users..."
                className="pl-10 bg-secondary/50"
              />
            </div>

            <Select value={timeFilter} onValueChange={(v: "global" | "weekly") => setTimeFilter(v)}>
              <SelectTrigger className="w-[150px] bg-secondary/50">
                <SelectValue placeholder="Time Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="global">All Time</SelectItem>
                <SelectItem value="weekly">Weekly</SelectItem>
              </SelectContent>
            </Select>

            <Select value={subjectFilter} onValueChange={setSubjectFilter}>
              <SelectTrigger className="w-[180px] bg-secondary/50">
                <SelectValue placeholder="All Subjects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subjects</SelectItem>
                {subjects.map(subject => (
                  <SelectItem key={subject.id} value={subject.id.toString()}>
                    {subject.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {/* Leaderboard List */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="animate-spin text-primary" size={32} />
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="glass-strong rounded-xl p-12 border border-border/50 text-center">
              <Trophy className="mx-auto text-muted-foreground mb-4" size={48} />
              <h3 className="text-lg font-semibold mb-2">No Rankings Yet</h3>
              <p className="text-muted-foreground">Take quizzes to appear on the leaderboard!</p>
            </div>
          ) : (
            leaderboard.map((user, index) => (
              <motion.div
                key={user.userId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="glass-strong rounded-xl p-4 border border-border/50 hover:border-primary/30 transition-all flex items-center gap-4"
              >
                {getRankDisplay(user.rank || pagination.page * pagination.size + index + 1)}
                <div className="flex-1">
                  <h3 className="font-semibold">{user.username}</h3>
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Zap size={14} className="text-yellow-400" /> {user.totalXp?.toLocaleString() ?? 0} XP
                    </span>
                    <span className="flex items-center gap-1">
                      <Target size={14} className="text-green-400" /> {user.averageAccuracy?.toFixed(0) ?? 0}%
                    </span>
                    <span className="flex items-center gap-1">
                      <Flame size={14} className="text-orange-400" /> {user.streakCount ?? 0} streak
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold gradient-text">
                    {user.leaderboardScore?.toFixed(0) ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">points</p>
                </div>
              </motion.div>
            ))
          )}
        </div>

        {/* Pagination */}
        {leaderboard.length > 0 && (
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
              disabled={pagination.page === 0}
            >
              <ChevronLeft size={16} />
            </Button>
            <span className="text-sm px-3 py-1 rounded-lg bg-secondary/50">
              {pagination.page + 1} / {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
              disabled={pagination.page >= pagination.totalPages - 1}
            >
              <ChevronRight size={16} />
            </Button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
