import { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Trophy, 
  Target, 
  Zap, 
  ArrowRight, 
  RotateCcw,
  Sparkles,
  XCircle,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp,
  PartyPopper,
  TrendingUp,
  TrendingDown,
  Brain
} from "lucide-react";
import confetti from "canvas-confetti";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { QuizAttemptResponse, Quiz, PerformanceLevel, Difficulty } from "@/lib/api";

const performanceConfig: Record<PerformanceLevel, { 
  color: string; 
  bg: string; 
  message: string; 
  icon: React.ReactNode 
}> = {
  WEAK: {
    color: "text-red-400",
    bg: "bg-red-500/20",
    message: "Keep practicing! You'll improve with time.",
    icon: <TrendingDown className="text-red-400" size={32} />
  },
  AVERAGE: {
    color: "text-yellow-400",
    bg: "bg-yellow-500/20",
    message: "Good effort! You're on the right track.",
    icon: <Target className="text-yellow-400" size={32} />
  },
  STRONG: {
    color: "text-green-400",
    bg: "bg-green-500/20",
    message: "Excellent work! You're mastering this topic!",
    icon: <Trophy className="text-green-400" size={32} />
  }
};

const difficultyColors: Record<Difficulty, string> = {
  EASY: "bg-green-500/20 text-green-400 border-green-500/50",
  MEDIUM: "bg-yellow-500/20 text-yellow-400 border-yellow-500/50",
  HARD: "bg-red-500/20 text-red-400 border-red-500/50",
};

type QuizResult = {
  matchId: number;
  quizId: number;
  quizTitle: string;
  player1Id: number;
  player1Name: string;
  player2Id: number | null;
  player2Name: string | null;
  player1Score: number;
  player2Score: number;
  winnerId: number | null;
  winnerName: string | null;
  status: string;
  startedAt: string;
  endedAt: string | null;
  player1XpEarned: number;
  player2XpEarned: number;
};

export default function QuizResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [result, setResult] = useState<QuizAttemptResponse | null>(location.state?.result || null);
  const [quiz, setQuiz] = useState<Quiz | null>(location.state?.quiz || null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setCurrentUserId(user.id || user.userId);
      } catch (e) {
        console.error("Failed to parse user", e);
      }
    }
  }, []);

  useEffect(() => {
    if (result && result.accuracyPercentage >= 80) {
      setShowConfetti(true);
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#f472b6']
      });
    }
  }, [result]);

  const config = result ? performanceConfig[result.performanceLevel] : null;

  if (!result) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">No results available</p>
        </div>
      </AppLayout>
    );
  }

  if (!config) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">No results available</p>
        </div>
      </AppLayout>
    );
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <AppLayout>
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="max-w-4xl mx-auto space-y-6"
      >
        {/* Header - Score Card */}
        <motion.div variants={itemVariants}>
          <div className={`
            relative overflow-hidden rounded-3xl p-8 border 
            ${config.bg} border-border/50
          `}>
            {/* Animated background pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-current to-transparent rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-current to-transparent rounded-full blur-3xl" />
            </div>

            <div className="relative flex flex-col md:flex-row items-center gap-8">
              {/* Circular Progress */}
              <div className="relative w-40 h-40 flex-shrink-0">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="80"
                    cy="80"
                    r="70"
                    stroke="currentColor"
                    strokeWidth="10"
                    fill="none"
                    className="text-border"
                  />
                  <motion.circle
                    cx="80"
                    cy="80"
                    r="70"
                    stroke="currentColor"
                    strokeWidth="10"
                    fill="none"
                    className={config.color}
                    strokeLinecap="round"
                    strokeDasharray={440}
                    initial={{ strokeDashoffset: 440 }}
                    animate={{ strokeDashoffset: 440 - (440 * result.accuracyPercentage / 100) }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.5, type: "spring" }}
                    className={`text-4xl font-bold ${config.color}`}
                  >
                    {result.accuracyPercentage.toFixed(0)}%
                  </motion.span>
                  <span className="text-xs text-muted-foreground">Accuracy</span>
                </div>
              </div>

              {/* Score Details */}
              <div className="flex-1 text-center md:text-left">
                <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                  {config.icon}
                  <h1 className={`text-3xl font-bold ${config.color}`}>
                    {result.performanceLevel} Performance!
                  </h1>
                </div>
                <p className="text-muted-foreground mb-4">{config.message}</p>
                
                <div className="flex flex-wrap justify-center md:justify-start gap-4">
                  <div className="glass px-4 py-2 rounded-xl">
                    <p className="text-sm text-muted-foreground">Score</p>
                    <p className="text-xl font-bold">{result.score.toFixed(1)}</p>
                  </div>
                  <div className="glass px-4 py-2 rounded-xl">
                    <p className="text-sm text-muted-foreground">Suggested Next</p>
                    <p className={`text-xl font-bold px-2 py-1 rounded border inline-block ${difficultyColors[result.suggestedNextDifficulty]}`}>
                      {result.suggestedNextDifficulty}
                    </p>
                  </div>
                </div>
              </div>

              {/* Confetti indicator */}
              {showConfetti && (
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  className="absolute top-4 right-4"
                >
                  <PartyPopper className="text-yellow-400" size={32} />
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Performance Breakdown */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-strong rounded-xl p-5 border border-border/50">
            <div className="flex items-center gap-3 mb-2">
              <CheckCircle2 className="text-green-400" size={20} />
              <span className="text-sm text-muted-foreground">Correct</span>
            </div>
            <p className="text-2xl font-bold text-green-400">
              {result.questionResults.filter(q => q.isCorrect).length}
            </p>
          </div>
          <div className="glass-strong rounded-xl p-5 border border-border/50">
            <div className="flex items-center gap-3 mb-2">
              <XCircle className="text-red-400" size={20} />
              <span className="text-sm text-muted-foreground">Incorrect</span>
            </div>
            <p className="text-2xl font-bold text-red-400">
              {result.questionResults.filter(q => !q.isCorrect).length}
            </p>
          </div>
          <div className="glass-strong rounded-xl p-5 border border-border/50">
            <div className="flex items-center gap-3 mb-2">
              <Brain className="text-primary" size={20} />
              <span className="text-sm text-muted-foreground">Total</span>
            </div>
            <p className="text-2xl font-bold text-primary">
              {result.questionResults.length}
            </p>
          </div>
        </motion.div>

        {/* AI Suggestions */}
        <motion.div variants={itemVariants} className="glass rounded-xl p-5 border border-border/30">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="text-yellow-400" size={20} />
            <h3 className="font-semibold">AI Insights</h3>
          </div>
          <div className="space-y-2 text-sm text-muted-foreground">
            {result.performanceLevel === "WEAK" && (
              <p>• Focus on understanding core concepts before attempting harder questions.</p>
            )}
            {result.performanceLevel === "AVERAGE" && (
              <p>• Practice more questions to improve speed and accuracy.</p>
            )}
            {result.performanceLevel === "STRONG" && (
              <p>• You're ready for more challenging questions! Try Hard difficulty.</p>
            )}
            <p>• Recommended next difficulty: <span className="text-primary font-medium">{result.suggestedNextDifficulty}</span></p>
          </div>
        </motion.div>

        {/* Question Review */}
        <motion.div variants={itemVariants}>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Target size={20} />
            Question Review
          </h3>
          <div className="space-y-3">
            {result.questionResults.map((q, index) => (
              <motion.div
                key={q.questionId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="glass-strong rounded-xl border border-border/50 overflow-hidden"
              >
                <button
                  onClick={() => setExpandedQuestion(expandedQuestion === index ? null : index)}
                  className="w-full p-4 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className={`
                      w-8 h-8 rounded-full flex items-center justify-center
                      ${q.isCorrect ? "bg-green-500/20" : "bg-red-500/20"}
                    `}>
                      {q.isCorrect ? (
                        <CheckCircle2 className="text-green-400" size={16} />
                      ) : (
                        <X className="text-red-400" size={16} />
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      Question {index + 1}
                    </span>
                  </div>
                  {expandedQuestion === index ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                
                  <AnimatePresence>
                    {expandedQuestion === index && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-4 pb-4"
                      >
                        <div className="pt-2 border-t border-border/50">
                          <p className="font-medium mb-3">{q.questionText}</p>
                          <div className="grid grid-cols-1 gap-2 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">Your answer:</span>
                              <span className={q.isCorrect ? "text-green-400" : "text-red-400"}>
                                {q.userAnswer || "No answer"}
                              </span>
                            </div>
                            {!q.isCorrect && (
                              <div className="flex items-center gap-2">
                                <span className="text-muted-foreground">Correct:</span>
                                <span className="text-green-400">{q.correctAnswer}</span>
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <span className="text-muted-foreground">Marks:</span>
                              <span>{q.marksObtained} / {q.marksObtained + (q.isCorrect ? 0 : 1)}</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Action Buttons */}
        <motion.div 
          variants={itemVariants}
          className="flex flex-col sm:flex-row gap-4"
        >
          <Button
            onClick={() => navigate("/quiz")}
            className="flex-1 gap-2"
            variant="outline"
          >
            <RotateCcw size={18} />
            Try Another Quiz
          </Button>
          <Button
            onClick={() => navigate("/quiz", { state: { suggestedDifficulty: result.suggestedNextDifficulty } })}
            className="flex-1 gap-2"
          >
            <Sparkles size={18} />
            Generate Next Adaptive Quiz
            <ArrowRight size={18} />
          </Button>
        </motion.div>
      </motion.div>
    </AppLayout>
  );
}
