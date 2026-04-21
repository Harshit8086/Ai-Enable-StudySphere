import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  History, 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight,
  Eye,
  Trophy,
  Target,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Loader2,
  PlayCircle,
  Clock
} from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { toast } from "sonner";
import { quizHistoryService, subjectApi, quizApi, Quiz } from "@/lib/api";

const performanceConfig = {
  STRONG: { color: "text-green-400", bg: "bg-green-500/20", border: "border-green-500/30", icon: Trophy, label: "Strong" },
  AVERAGE: { color: "text-yellow-400", bg: "bg-yellow-500/20", border: "border-yellow-500/30", icon: Target, label: "Average" },
  WEAK: { color: "text-red-400", bg: "bg-red-500/20", border: "border-red-500/30", icon: TrendingDown, label: "Weak" }
};

const difficultyColors = {
  EASY: "bg-green-500/20 text-green-400 border-green-500/30",
  MEDIUM: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  HARD: "bg-red-500/20 text-red-400 border-red-500/30"
};

export default function QuizHistoryPage() {
  const navigate = useNavigate();
  
  const [history, setHistory] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 0, size: 10, totalElements: 0, totalPages: 0 });
  const [filters, setFilters] = useState({ subjectId: "all", difficulty: "all", search: "" });
  const [inProgressQuizzes, setInProgressQuizzes] = useState<Quiz[]>([]);

  useEffect(() => {
    fetchSubjects();
    fetchInProgressQuizzes();
    fetchHistory();
  }, []);

  // Refresh data when page becomes visible (e.g., after returning from quiz)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchInProgressQuizzes();
        fetchHistory();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleVisibilityChange);
    };
  }, []);

  const fetchInProgressQuizzes = async () => {
    try {
      const res = await quizApi.getAllQuizzes();
      const allQuizzes: Quiz[] = res.data;
      
      const inProgress = allQuizzes.filter(quiz => {
        const savedState = localStorage.getItem(`quiz_attempt_${quiz.id}`);
        return savedState !== null;
      });
      
      setInProgressQuizzes(inProgress);
    } catch (err) {
      console.error("Failed to fetch in-progress quizzes:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [pagination.page, filters.subjectId, filters.difficulty]);

  const fetchSubjects = async () => {
    try {
      const res = await subjectApi.getAll();
      setSubjects(res.data);
    } catch (err) {
      console.error("Failed to fetch subjects:", err);
    }
  };

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await quizHistoryService.getQuizHistory(
        pagination.page,
        pagination.size,
        filters.subjectId === "all" ? null : filters.subjectId,
        filters.difficulty === "all" ? null : filters.difficulty
      );
      console.log("Quiz history response:", res.data);
      setHistory(res.data.content);
      setPagination(prev => ({
        ...prev,
        totalElements: res.data.totalElements,
        totalPages: res.data.totalPages,
        last: res.data.last
      }));
    } catch (err: any) {
      console.error("Failed to fetch quiz history:", err);
      toast.error(err.response?.data?.message || "Failed to load quiz history");
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 0 && newPage < pagination.totalPages) {
      setPagination(prev => ({ ...prev, page: newPage }));
    }
  };

  const handleViewDetails = (attemptId) => {
    navigate(`/quiz/history/${attemptId}`);
  };

  const handleResumeQuiz = (quiz: Quiz) => {
    navigate(`/quiz/${quiz.id}`, { state: { quiz } });
  };

  const filteredHistory = filters.search 
    ? history.filter(h => h.title?.toLowerCase().includes(filters.search.toLowerCase()))
    : history;

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* In Progress Quizzes Section */}
        {inProgressQuizzes.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-strong rounded-xl p-5 border border-yellow-500/30 bg-yellow-500/5"
          >
            <div className="flex items-center gap-2 mb-4">
              <Clock className="text-yellow-400" size={20} />
              <h2 className="text-lg font-semibold text-yellow-400">In Progress ({inProgressQuizzes.length})</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {inProgressQuizzes.map((quiz) => (
                <div
                  key={quiz.id}
                  className="glass rounded-lg p-4 border border-border/30 hover:border-yellow-500/50 transition-all"
                >
                  <h3 className="font-medium mb-2 line-clamp-1">{quiz.title}</h3>
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded-full text-xs border ${difficultyColors[quiz.difficulty]}`}>
                      {quiz.difficulty}
                    </span>
                    <Button 
                      size="sm" 
                      onClick={() => handleResumeQuiz(quiz)}
                      className="gap-1 bg-yellow-600 hover:bg-yellow-700"
                    >
                      <PlayCircle size={16} />
                      Resume
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3"
        >
          <div className="p-3 rounded-xl bg-primary/10">
            <History className="text-primary" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold gradient-text">Quiz History</h1>
            <p className="text-sm text-muted-foreground">Review your past quiz attempts</p>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-strong rounded-xl p-4 border border-border/50"
        >
          <div className="flex flex-wrap gap-4 items-center">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <Input
                placeholder="Search quizzes..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="pl-10 bg-secondary/50"
              />
            </div>

            {/* Subject Filter */}
            <Select 
              value={filters.subjectId} 
              onValueChange={(value) => setFilters(prev => ({ ...prev, subjectId: value }))}
            >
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

            {/* Difficulty Filter */}
            <Select 
              value={filters.difficulty} 
              onValueChange={(value) => setFilters(prev => ({ ...prev, difficulty: value }))}
            >
              <SelectTrigger className="w-[150px] bg-secondary/50">
                <SelectValue placeholder="All Difficulties" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Difficulties</SelectItem>
                <SelectItem value="EASY">Easy</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="HARD">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {/* Quiz List */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="animate-spin text-primary" size={32} />
            </div>
          ) : filteredHistory.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-strong rounded-xl p-12 border border-border/50 text-center"
            >
              <AlertCircle className="mx-auto text-muted-foreground mb-4" size={48} />
              <h3 className="text-lg font-semibold mb-2">No Quiz History</h3>
              <p className="text-muted-foreground mb-4">You haven't taken any quizzes yet.</p>
              <Button onClick={() => navigate("/quiz")} className="gap-2">
                <Trophy size={18} />
                Take Your First Quiz
              </Button>
            </motion.div>
          ) : (
            filteredHistory.map((attempt, index) => {
              const config = performanceConfig[attempt.performanceLevel] || performanceConfig.AVERAGE;
              const Icon = config.icon;
              
              return (
                <motion.div
                  key={attempt.attemptId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="glass-strong rounded-xl p-5 border border-border/50 hover:border-primary/30 transition-all group"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Left Info */}
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1 group-hover:text-primary transition-colors">
                        {attempt.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Target size={14} />
                          {attempt.subjectName}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs border ${difficultyColors[attempt.difficulty]}`}>
                          {attempt.difficulty}
                        </span>
                        <span>{new Date(attempt.completedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Right Stats */}
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <p className="text-2xl font-bold">
                          {typeof attempt.accuracyPercentage === 'number' ? attempt.accuracyPercentage.toFixed(0) : 0}%
                        </p>
                        <p className="text-xs text-muted-foreground">Accuracy</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold">
                          {Number(attempt.correctAnswersCount) || 0}/{Number(attempt.totalQuestions) || 0}
                        </p>
                        <p className="text-xs text-muted-foreground">Score</p>
                      </div>
                      <div className={`px-3 py-2 rounded-xl border ${config.bg} ${config.border}`}>
                        <div className="flex items-center gap-2">
                          <Icon className={config.color} size={18} />
                          <span className={`font-semibold ${config.color}`}>{config.label}</span>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(attempt.attemptId)}
                        className="gap-2"
                      >
                        <Eye size={16} />
                        View
                      </Button>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {filteredHistory.length > 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-between"
          >
            <p className="text-sm text-muted-foreground">
              Showing {pagination.page * pagination.size + 1} to {Math.min((pagination.page + 1) * pagination.size, pagination.totalElements)} of {pagination.totalElements} results
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page - 1)}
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
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.last}
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
