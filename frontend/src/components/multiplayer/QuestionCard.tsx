import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle } from "lucide-react";
import { QuestionMessage } from "@/lib/api/multiplayer";
import { cn } from "@/lib/utils";

interface QuestionCardProps {
  question: QuestionMessage;
  selectedAnswer: string | null;
  onSelectAnswer: (answer: string) => void;
  disabled?: boolean;
  showResult?: boolean;
  correctAnswer?: string;
  isLastFive?: boolean;
}

export function QuestionCard({
  question,
  selectedAnswer,
  onSelectAnswer,
  disabled = false,
  showResult = false,
  correctAnswer,
  isLastFive = false,
}: QuestionCardProps) {
  console.log("QuestionCard rendering:", question.questionIndex, question.questionText?.substring(0, 30));
  
  return (
    <motion.div
      key={question.questionIndex}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="glass-strong rounded-2xl p-6 border border-border/50"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
            <HelpCircle className="w-4 h-4 text-primary" />
          </div>
          <span className="text-sm text-muted-foreground">
            Question {question.questionIndex} of {question.totalQuestions}
          </span>
        </div>
        <div className="text-sm font-medium text-primary">
          +{question.marks} pts
        </div>
      </div>

      <h2 className="text-xl font-semibold mb-6">{question.questionText}</h2>

      <div className="space-y-3">
        <AnimatePresence mode="wait">
          {question.options.map((option, index) => {
            const optionLetter = String.fromCharCode(65 + index);
            const isSelected = selectedAnswer === option;
            const isCorrect = showResult && option === correctAnswer;
            const isWrong = showResult && isSelected && option !== correctAnswer;

            return (
              <motion.button
                key={index}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => !disabled && onSelectAnswer(option)}
                disabled={disabled}
                className={cn(
                  "w-full p-4 rounded-xl text-left transition-all relative overflow-hidden",
                  "border-2",
                  isCorrect && "bg-green-500/20 border-green-500",
                  isWrong && "bg-red-500/20 border-red-500",
                  !showResult && isSelected && "bg-primary/20 border-primary",
                  !showResult && !isSelected && "bg-secondary/50 border-border hover:border-primary/50",
                  disabled && !isSelected && "opacity-50 cursor-not-allowed",
                  isLastFive && !disabled && !isSelected && "border-red-500/50 animate-pulse"
                )}
              >
                <div className="flex items-center gap-3 relative z-10">
                  <span className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center font-mono text-sm font-bold",
                    isSelected || isCorrect || isWrong
                      ? "bg-primary/20 text-primary"
                      : "bg-secondary text-muted-foreground"
                  )}>
                    {optionLetter}
                  </span>
                  <span className="flex-1">{option}</span>
                  {isCorrect && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="text-green-500"
                    >
                      ✓
                    </motion.span>
                  )}
                  {isWrong && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="text-red-500"
                    >
                      ✗
                    </motion.span>
                  )}
                </div>

                {(isSelected || isCorrect || isWrong) && (
                  <motion.div
                    className={cn(
                      "absolute inset-0 opacity-10",
                      isCorrect && "bg-green-500",
                      isWrong && "bg-red-500",
                      isSelected && !showResult && "bg-primary"
                    )}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                )}
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
