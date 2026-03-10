import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Send,
  Timer as TimerIcon,
  Brain
} from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { quizApi, Quiz, Difficulty } from "@/lib/api";

interface PersistentQuizState {
  quiz: Quiz;
  answers: Record<number, string>;
  currentQuestion: number;
  quizStartTime: number;
}

const getStorageKey = (id: number) => `quiz_attempt_${id}`;

const saveQuizState = (quiz: Quiz, answers: Record<number, string>, currentQuestion: number, quizStartTime: number) => {
  const state: PersistentQuizState = { quiz, answers, currentQuestion, quizStartTime };
  localStorage.setItem(getStorageKey(quiz.id), JSON.stringify(state));
};

const loadQuizState = (quizId: number): PersistentQuizState | null => {
  const stored = localStorage.getItem(getStorageKey(quizId));
  if (!stored) return null;
  try {
    return JSON.parse(stored) as PersistentQuizState;
  } catch {
    return null;
  }
};

const clearQuizState = (quizId: number) => {
  localStorage.removeItem(getStorageKey(quizId));
};

const difficultyColors: Record<Difficulty, string> = {
  EASY: "bg-green-500/20 text-green-400 border-green-500/50",
  MEDIUM: "bg-yellow-500/20 text-yellow-400 border-yellow-500/50",
  HARD: "bg-red-500/20 text-red-400 border-red-500/50",
};

export default function QuizAttemptPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [quiz, setQuiz] = useState<Quiz | null>(location.state?.quiz || null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [quizStartTime, setQuizStartTime] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);
  const hasSubmittedRef = useRef(false);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerChange = (questionId: number, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const handleSubmit = useCallback(async () => {
    if (!quiz || isSubmitting) return;

    hasSubmittedRef.current = true;
    setIsSubmitting(true);
    try {
      const res = await quizApi.submitQuizAttempt(quiz.id, answers);
      clearQuizState(quiz.id);
      toast.success("Quiz submitted successfully!");
      navigate(`/quiz/result/${res.data.attemptId}`, { 
        state: { 
          result: res.data,
          quiz: quiz 
        } 
      });
    } catch (err: any) {
      console.error("Failed to submit quiz:", err);
      const errorMessage = err.response?.data?.message || "Failed to submit quiz. Please try again.";
      setError(errorMessage);
      toast.error(errorMessage);
      setIsSubmitting(false);
      hasSubmittedRef.current = false;
    }
  }, [quiz, answers, navigate, isSubmitting]);

  // Load quiz if not passed via state
  useEffect(() => {
    const initQuiz = async () => {
      hasSubmittedRef.current = false;
      const id = parseInt(quizId || "");
      
      if (quiz) {
        const savedState = loadQuizState(quiz.id);
        if (savedState) {
          setAnswers(savedState.answers);
          setCurrentQuestion(savedState.currentQuestion);
          setQuizStartTime(savedState.quizStartTime);
          const elapsed = Math.floor((Date.now() - savedState.quizStartTime) / 1000);
          setTimeLeft(Math.max(0, quiz.timeLimitSeconds - elapsed));
        } else {
          setQuizStartTime(Date.now());
          setTimeLeft(quiz.timeLimitSeconds);
        }
      } else if (quizId && !isNaN(id)) {
        try {
          const res = await quizApi.getQuizById(id);
          setQuiz(res.data);
          
          const savedState = loadQuizState(res.data.id);
          if (savedState) {
            setAnswers(savedState.answers);
            setCurrentQuestion(savedState.currentQuestion);
            setQuizStartTime(savedState.quizStartTime);
            const elapsed = Math.floor((Date.now() - savedState.quizStartTime) / 1000);
            setTimeLeft(Math.max(0, res.data.timeLimitSeconds - elapsed));
          } else {
            setQuizStartTime(Date.now());
            setTimeLeft(res.data.timeLimitSeconds);
          }
        } catch (err) {
          console.error("Failed to load quiz:", err);
          setError("Failed to load quiz");
        }
      }
    };
    initQuiz();
  }, [quizId]);

  // Timer countdown - calculates from quizStartTime to handle persistence
  useEffect(() => {
    if (!quiz || timeLeft <= 0 || isSubmitting) return;

    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - quizStartTime) / 1000);
      const remaining = Math.max(0, quiz.timeLimitSeconds - elapsed);
      setTimeLeft(remaining);
    }, 1000);

    return () => clearInterval(timer);
  }, [quiz, quizStartTime, isSubmitting]);

  // Auto-submit when time runs out
  useEffect(() => {
    if (timeLeft <= 0 && quiz && quizStartTime > 0 && !isSubmitting && !hasSubmittedRef.current) {
      hasSubmittedRef.current = true;
      handleSubmit();
    }
  }, [timeLeft, quiz, quizStartTime, isSubmitting, handleSubmit]);

  // Persist quiz state to localStorage
  useEffect(() => {
    if (quiz && quizStartTime > 0) {
      saveQuizState(quiz, answers, currentQuestion, quizStartTime);
    }
  }, [quiz, answers, currentQuestion, quizStartTime]);

  // Mark as loaded after a brief animation
  useEffect(() => {
    if (quiz) {
      setTimeout(() => setIsLoaded(true), 100);
    }
  }, [quiz]);

  if (!quiz) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      </AppLayout>
    );
  }

  const questions = quiz.questions;
  const question = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;
  const answeredCount = Object.keys(answers).length;

  return (
    <AppLayout>
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: isLoaded ? 1 : 0, y: isLoaded ? 0 : -20 }}
          className="glass-strong rounded-2xl p-4 mb-6 border border-border/50"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="font-semibold">{quiz.title}</h1>
              <p className="text-sm text-muted-foreground">
                Question {currentQuestion + 1} of {questions.length}
              </p>
            </div>
            <div className={`
              flex items-center gap-2 px-4 py-2 rounded-xl border
              ${timeLeft < 60 ? "bg-red-500/20 text-red-400 border-red-500/50 animate-pulse" : "glass"}
            `}>
              <TimerIcon size={20} />
              <span className="font-mono text-xl font-bold">{formatTime(timeLeft)}</span>
            </div>
          </div>
          
          <Progress value={progress} className="h-2" />
          
          <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
            <span>{answeredCount} answered</span>
            <span className={`px-2 py-1 rounded-full text-xs border ${difficultyColors[quiz.difficulty]}`}>
              {quiz.difficulty}
            </span>
          </div>
        </motion.div>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="glass-strong rounded-2xl p-6 border border-border/50 mb-6"
          >
            <div className="flex items-start gap-4 mb-6">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <Brain className="text-primary" size={20} />
              </div>
              <div>
                <p className="text-lg font-medium">{question.questionText}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {question.marks} {question.marks === 1 ? "mark" : "marks"}
                </p>
              </div>
            </div>

            {/* Answer Options */}
            <div className="mt-6">
              {question.type === "MCQ" && (
                <RadioGroup
                  value={answers[question.id] || ""}
                  onValueChange={(value) => handleAnswerChange(question.id, value)}
                  className="space-y-3"
                >
                  {question.options?.map((option, index) => (
                    <motion.label
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className={`
                        flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all
                        ${answers[question.id] === option 
                          ? "bg-primary/20 border-primary" 
                          : "bg-secondary/30 border-border hover:border-primary/50"
                        }
                      `}
                    >
                      <RadioGroupItem value={option} />
                      <span>{option}</span>
                    </motion.label>
                  ))}
                </RadioGroup>
              )}

              {question.type === "TRUE_FALSE" && (
                <RadioGroup
                  value={answers[question.id] || ""}
                  onValueChange={(value) => handleAnswerChange(question.id, value)}
                  className="flex gap-4"
                >
                  {["True", "False"].map((option) => (
                    <label
                      key={option}
                      className={`
                        flex-1 flex items-center justify-center gap-2 p-4 rounded-xl border cursor-pointer transition-all
                        ${answers[question.id] === option 
                          ? "bg-primary/20 border-primary" 
                          : "bg-secondary/30 border-border hover:border-primary/50"
                        }
                      `}
                    >
                      <RadioGroupItem value={option} />
                      <span className="font-medium">{option}</span>
                    </label>
                  ))}
                </RadioGroup>
              )}

              {question.type === "SHORT_ANSWER" && (
                <Input
                  value={answers[question.id] || ""}
                  onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                  placeholder="Type your answer here..."
                  className="glass bg-secondary/50"
                />
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: isLoaded ? 1 : 0, y: isLoaded ? 0 : 20 }}
          className="flex items-center justify-between"
        >
          <Button
            variant="outline"
            onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
            disabled={currentQuestion === 0}
            className="gap-2"
          >
            <ChevronLeft size={18} />
            Previous
          </Button>

          <div className="flex gap-2">
            {/* Question dots */}
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestion(index)}
                className={`
                  w-3 h-3 rounded-full transition-all
                  ${index === currentQuestion 
                    ? "bg-primary scale-125" 
                    : answers[questions[index].id]
                      ? "bg-green-500" 
                      : "bg-secondary"
                  }
                `}
              />
            ))}
          </div>

          {currentQuestion === questions.length - 1 ? (
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || answeredCount < questions.length}
              className="gap-2 bg-green-600 hover:bg-green-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={18} />
                  Submit Quiz
                </>
              )}
            </Button>
          ) : (
            <Button
              onClick={() => setCurrentQuestion(prev => Math.min(questions.length - 1, prev + 1))}
              className="gap-2"
            >
              Next
              <ChevronRight size={18} />
            </Button>
          )}
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="fixed bottom-4 right-4 p-4 rounded-lg bg-red-500/20 border border-red-500/50 text-red-400 flex items-center gap-2"
            >
              <AlertCircle size={20} />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Warning if unanswered questions */}
        {answeredCount < questions.length && currentQuestion === questions.length - 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-4 rounded-lg bg-yellow-500/20 border border-yellow-500/50 text-yellow-400 text-center"
          >
            You have {questions.length - answeredCount} unanswered question(s)
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
