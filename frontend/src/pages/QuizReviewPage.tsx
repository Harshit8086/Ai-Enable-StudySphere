import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Trophy,
  Target,
  TrendingDown,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Sparkles,
  Loader2,
  AlertCircle,
  Clock,
  Lightbulb
} from "lucide-react";
import confetti from "canvas-confetti";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { quizHistoryService } from "@/lib/api";
import { quizAiApi, QuestionExplanation } from "@/lib/api/quizAi";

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

export default function QuizReviewPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();

  const [details, setDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(0);
  const [explanations, setExplanations] = useState<QuestionExplanation[]>([]);
  const [explanationsLoading, setExplanationsLoading] = useState(false);

  useEffect(() => {
    if (attemptId) {
      fetchDetails();
    }
  }, [attemptId]);

  useEffect(() => {
    if (details && details.accuracyPercentage >= 80) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef']
      });
    }
  }, [details]);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const res = await quizHistoryService.getQuizAttemptDetails(parseInt(attemptId!));
      setDetails(res.data);
      fetchExplanations();
    } catch (err: any) {
      console.error("Failed to fetch quiz details:", err);
      setError(err.response?.data?.message || "Failed to load quiz details");
      toast.error("Failed to load quiz details");
    } finally {
      setLoading(false);
    }
  };

  const fetchExplanations = async () => {
    setExplanationsLoading(true);
    try {
      const res = await quizAiApi.getExplanations(Number(attemptId));
      setExplanations(res.data);
    } catch (err) {
      console.error("Failed to fetch explanations:", err);
    } finally {
      setExplanationsLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AppLayout>
    );
  }

  if (error || !details) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto">
          <Button variant="outline" onClick={() => navigate("/quiz/history")} className="mb-4 gap-2">
            <ArrowLeft size={18} />
            Back to History
          </Button>
          <div className="glass-strong rounded-xl p-12 border border-border/50 text-center">
            <AlertCircle className="mx-auto text-red-400 mb-4" size={48} />
            <h3 className="text-lg font-semibold mb-2">Quiz Not Found</h3>
            <p className="text-muted-foreground mb-4">{error || "Unable to load quiz details"}</p>
            <Button onClick={() => navigate("/quiz/history")}>
              Go to History
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const config = performanceConfig[details.performanceLevel];
  const Icon = config.icon;

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Back Button */}
        <Button variant="outline" onClick={() => navigate("/quiz/history")} className="gap-2">
          <ArrowLeft size={18} />
          Back to History
        </Button>

        {/* Score Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`relative overflow-hidden rounded-3xl p-8 border ${config.bg} ${config.border}`}
        >
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-current to-transparent rounded-full blur-3xl" />
          </div>

          <div className="relative flex flex-col md:flex-row items-center gap-8">
            {/* Circular Progress */}
            <div className="relative w-32 h-32 flex-shrink-0">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="none" className="text-border" />
                <motion.circle
                  cx="64" cy="64" r="56"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  className={config.color}
                  strokeLinecap="round"
                  strokeDasharray={352}
                  initial={{ strokeDashoffset: 352 }}
                  animate={{ strokeDashoffset: 352 - (352 * details.accuracyPercentage / 100) }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-3xl font-bold ${config.color}`}>
                  {details.accuracyPercentage.toFixed(0)}%
                </span>
              </div>
            </div>

            {/* Details */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                <Icon className={config.color} size={28} />
                <h1 className={`text-2xl font-bold ${config.color}`}>
                  {config.label} Performance!
                </h1>
              </div>
              <h2 className="text-xl font-semibold mb-1">{details.title}</h2>
              <p className="text-muted-foreground mb-4">{details.subjectName}</p>

              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <span className={`px-3 py-1 rounded-full text-sm border ${difficultyColors[details.difficulty]}`}>
                  {details.difficulty}
                </span>
                <span className="px-3 py-1 rounded-full text-sm bg-secondary/50 border border-border">
                  {details.correctAnswersCount}/{details.totalQuestions} Correct
                </span>
                <span className="px-3 py-1 rounded-full text-sm bg-secondary/50 border border-border">
                  Score: {details.totalScore}/{details.totalMarks}
                </span>
              </div>
            </div>

            {/* Suggestion */}
            <div className="glass px-4 py-3 rounded-xl">
              <p className="text-xs text-muted-foreground mb-1">Next Recommended</p>
              <p className={`font-semibold ${details.suggestedNextDifficulty ? difficultyColors[details.suggestedNextDifficulty]?.split(' ')[1] : 'text-muted-foreground'}`}>
                {details.suggestedNextDifficulty || "N/A"}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-strong rounded-xl p-4 border border-border/50 text-center">
            <CheckCircle2 className="mx-auto text-green-400 mb-2" size={24} />
            <p className="text-2xl font-bold text-green-400">{details.correctAnswersCount}</p>
            <p className="text-xs text-muted-foreground">Correct</p>
          </div>
          <div className="glass-strong rounded-xl p-4 border border-border/50 text-center">
            <XCircle className="mx-auto text-red-400 mb-2" size={24} />
            <p className="text-2xl font-bold text-red-400">{details.wrongAnswersCount}</p>
            <p className="text-xs text-muted-foreground">Wrong</p>
          </div>
          <div className="glass-strong rounded-xl p-4 border border-border/50 text-center">
            <Clock className="mx-auto text-primary mb-2" size={24} />
            <p className="text-2xl font-bold text-primary">{details.totalQuestions}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </div>
        </div>

        {/* Questions Review */}
        <div>
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Target size={20} />
            Question Review
          </h3>
          <div className="space-y-3">
            {details.questions.map((question: any, index: number) => (
              <motion.div
                key={question.questionId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`glass-strong rounded-xl border overflow-hidden ${question.isCorrect
                    ? "border-green-500/30"
                    : "border-red-500/30"
                  }`}
              >
                <button
                  onClick={() => setExpandedQuestion(expandedQuestion === index ? null : index)}
                  className="w-full p-4 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${question.isCorrect ? "bg-green-500/20" : "bg-red-500/20"
                      }`}>
                      {question.isCorrect ? (
                        <CheckCircle2 className="text-green-400" size={16} />
                      ) : (
                        <XCircle className="text-red-400" size={16} />
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      Question {index + 1}
                    </span>
                    <span className={`text-sm ${question.isCorrect ? "text-green-400" : "text-red-400"
                      }`}>
                      {question.isCorrect ? "+" : ""}{question.marksObtained}/{question.totalMarks}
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
                        <p className="font-medium mb-4">{question.questionText}</p>

                        {question.options && question.options.length > 0 && (
                          <div className="space-y-2 mb-4">
                            {question.options.map((option: string, optIdx: number) => {
                              const isSelected = question.selectedAnswer === option;
                              const isCorrect = question.correctAnswer === option;

                              return (
                                <div
                                  key={optIdx}
                                  className={`p-3 rounded-lg border ${isCorrect
                                      ? "bg-green-500/20 border-green-500/50"
                                      : isSelected
                                        ? "bg-red-500/20 border-red-500/50"
                                        : "bg-secondary/30 border-border"
                                    }`}
                                >
                                  <span className="font-medium">{option}</span>
                                  {isCorrect && <CheckCircle2 className="inline ml-2 text-green-400" size={16} />}
                                  {isSelected && !isCorrect && <XCircle className="inline ml-2 text-red-400" size={16} />}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div className={`p-3 rounded-lg ${question.isCorrect ? "bg-green-500/10" : "bg-red-500/10"
                            }`}>
                            <p className="text-muted-foreground mb-1">Your Answer</p>
                            <p className={question.isCorrect ? "text-green-400" : "text-red-400"}>
                              {question.selectedAnswer || "Not answered"}
                            </p>
                          </div>
                          <div className="p-3 rounded-lg bg-green-500/10">
                            <p className="text-muted-foreground mb-1">Correct Answer</p>
                            <p className="text-green-400">{question.correctAnswer}</p>
                          </div>
                        </div>

                        {!question.isCorrect && explanations.length > 0 && (
                          <div className="mt-4 space-y-3">
                            {explanations
                              .filter((e: any) => Number(e.questionId || e.question_id) === Number(question.questionId))
                              .map((exp: any, idx: number) => (
                                <div key={idx} className="space-y-2">
                                  {(exp.explanationText || exp.explanation_text) && (
                                    <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30">
                                      <div className="flex items-center gap-2 mb-2">
                                        <Lightbulb className="text-blue-400" size={18} />
                                        <p className="text-sm font-semibold text-blue-400">AI Explanation</p>
                                      </div>
                                      <p className="text-sm text-blue-100/80 leading-relaxed">
                                        {exp.explanationText || exp.explanation_text}
                                      </p>
                                    </div>
                                  )}

                                  {(exp.improvementSuggestion || exp.improvement_suggestive) && (
                                    <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/30">
                                      <div className="flex items-center gap-2 mb-2">
                                        <Sparkles className="text-yellow-400" size={18} />
                                        <p className="text-sm font-semibold text-yellow-400">Improvement Strategy</p>
                                      </div>
                                      <p className="text-sm text-yellow-100/80 leading-relaxed">
                                        {exp.improvementSuggestion || exp.improvement_suggestive}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Button
            variant="outline"
            onClick={() => navigate("/quiz/history")}
            className="flex-1 gap-2"
          >
            <RotateCcw size={18} />
            Try Another Quiz
          </Button>
          <Button
            onClick={() => navigate("/quiz", { state: { suggestedDifficulty: details.suggestedNextDifficulty } })}
            className="flex-1 gap-2"
          >
            <Sparkles size={18} />
            Generate Adaptive Quiz
          </Button>
        </div>
      </div>
    </AppLayout>
  );
}
