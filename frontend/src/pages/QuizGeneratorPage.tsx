import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "react-router-dom";
import { 
  Brain, 
  BookOpen, 
  Target, 
  Zap, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Sparkles,
  TrendingUp,
  Zap as ZapIcon
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  subjectApi, 
  topicApi, 
  quizApi, 
  Subject, 
  Topic, 
  Difficulty,
  PerformanceSummary
} from "@/lib/api";

const difficulties: { value: Difficulty; label: string; color: string; description: string }[] = [
  { value: "EASY", label: "Easy", color: "text-green-400", description: "Build confidence" },
  { value: "MEDIUM", label: "Medium", color: "text-yellow-400", description: "Balanced challenge" },
  { value: "HARD", label: "Hard", color: "text-red-400", description: "Push your limits" },
];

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

export default function QuizGeneratorPage() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get suggested difficulty from result page
  const suggestedDifficulty = location.state?.suggestedDifficulty as Difficulty | undefined;
  
  // Form state
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [selectedTopics, setSelectedTopics] = useState<number[]>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>(suggestedDifficulty || "MEDIUM");
  const [questionCount, setQuestionCount] = useState(10);
  
  // UI state
  const [loading, setLoading] = useState(false);
  const [subjectsLoading, setSubjectsLoading] = useState(true);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [error, setError] = useState("");
  const [performanceSummary, setPerformanceSummary] = useState<PerformanceSummary | null>(null);

  // Fetch subjects on mount
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const res = await subjectApi.getAll();
        setSubjects(res.data);
      } catch (err) {
        console.error("Failed to fetch subjects:", err);
        setError("Failed to load subjects");
      } finally {
        setSubjectsLoading(false);
      }
    };
    fetchSubjects();
  }, []);

  // Fetch topics when subject changes
  useEffect(() => {
    if (!selectedSubject) {
      setTopics([]);
      setSelectedTopics([]);
      return;
    }

    const fetchTopics = async () => {
      setTopicsLoading(true);
      try {
        const res = await topicApi.getBySubject(parseInt(selectedSubject));
        setTopics(res.data);
      } catch (err) {
        console.error("Failed to fetch topics:", err);
      } finally {
        setTopicsLoading(false);
      }
    };
    fetchTopics();
  }, [selectedSubject]);

  // Fetch performance summary
  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await quizApi.getPerformanceSummary();
        setPerformanceSummary(res.data);
      } catch (err) {
        console.error("Failed to fetch performance summary:", err);
      }
    };
    fetchSummary();
  }, []);

  const handleTopicToggle = (topicId: number) => {
    setSelectedTopics(prev => 
      prev.includes(topicId)
        ? prev.filter(id => id !== topicId)
        : [...prev, topicId]
    );
  };

  const handleGenerateQuiz = async () => {
    if (!selectedSubject || selectedTopics.length === 0) {
      setError("Please select a subject and at least one topic");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const res = await quizApi.generateQuiz({
        subjectId: parseInt(selectedSubject),
        topicIds: selectedTopics,
        difficulty,
        numberOfQuestions: questionCount,
      });
      
      toast.success("Quiz generated successfully!");
      navigate(`/quiz/${res.data.id}`, { state: { quiz: res.data } });
    } catch (err: any) {
      console.error("Failed to generate quiz:", err);
      const errorMessage = err.response?.data?.message || "Failed to generate quiz. Please try again.";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = selectedSubject && selectedTopics.length > 0;

  return (
    <AppLayout>
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="max-w-4xl mx-auto space-y-8"
      >
        {/* Header */}
        <motion.div variants={itemVariants} className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-4">
            <Sparkles size={16} />
            <span className="text-sm font-medium">AI-Powered Learning</span>
          </div>
          <h1 className="text-3xl font-bold gradient-text">AI Quiz Generator</h1>
          <p className="text-muted-foreground mt-2">
            Generate personalized quizzes tailored to your learning progress
          </p>
        </motion.div>

        {/* Performance Summary Card */}
        {performanceSummary && (
          <motion.div 
            variants={itemVariants}
            className="glass-strong rounded-2xl p-6 border border-border/50"
          >
            <div className="flex items-center gap-2 mb-4">
              <Target className="text-primary" size={20} />
              <h3 className="font-semibold">Your Performance</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{performanceSummary.totalQuizzesAttempted}</p>
                <p className="text-xs text-muted-foreground">Quizzes Taken</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-400">
                  {performanceSummary.averageAccuracy.toFixed(0)}%
                </p>
                <p className="text-xs text-muted-foreground">Avg Accuracy</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-yellow-400">{performanceSummary.recommendedDifficulty}</p>
                <p className="text-xs text-muted-foreground">Recommended</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-400">
                  {performanceSummary.strongSubjects.length}
                </p>
                <p className="text-xs text-muted-foreground">Strong Areas</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Configuration Form */}
        <motion.div 
          variants={itemVariants}
          className="glass-strong rounded-2xl p-8 border border-border/50"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-primary/10">
              <Brain className="text-primary" size={24} />
            </div>
            <div>
              <h2 className="text-xl font-semibold">Quiz Configuration</h2>
              <p className="text-sm text-muted-foreground">Customize your quiz</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Subject Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <BookOpen size={16} />
                Select Subject
              </label>
              {subjectsLoading ? (
                <div className="h-10 rounded-lg bg-secondary/50 animate-pulse" />
              ) : subjects.length === 0 ? (
                <p className="text-muted-foreground text-sm py-4">
                  No subjects available. Create a subject first.
                </p>
              ) : (
                <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                  <SelectTrigger className="glass bg-secondary/50">
                    <SelectValue placeholder="Choose a subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map(subject => (
                      <SelectItem key={subject.id} value={subject.id.toString()}>
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: subject.color }}
                          />
                          {subject.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Topic Multi-Select */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <CheckCircle2 size={16} />
                Select Topics ({selectedTopics.length} selected)
              </label>
              {topicsLoading ? (
                <div className="grid grid-cols-2 gap-2">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-10 rounded-lg bg-secondary/50 animate-pulse" />
                  ))}
                </div>
              ) : topics.length === 0 ? (
                <p className="text-muted-foreground text-sm py-4">
                  {selectedSubject ? "No topics in this subject" : "Select a subject first"}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {topics.map(topic => (
                    <motion.button
                      key={topic.id}
                      onClick={() => handleTopicToggle(topic.id)}
                      className={`
                        p-3 rounded-lg border text-left text-sm transition-all
                        ${selectedTopics.includes(topic.id) 
                          ? "bg-primary/20 border-primary text-primary" 
                          : "bg-secondary/30 border-border hover:border-primary/50"
                        }
                      `}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="flex items-center gap-2">
                        {selectedTopics.includes(topic.id) ? (
                          <CheckCircle2 size={16} />
                        ) : (
                          <div className="w-4 h-4 rounded-full border-2" />
                        )}
                        {topic.title || topic.name}
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </div>

            {/* Difficulty Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Zap size={16} />
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-3">
                {difficulties.map(diff => (
                  <motion.button
                    key={diff.value}
                    onClick={() => setDifficulty(diff.value)}
                    className={`
                      p-4 rounded-xl border text-center transition-all
                      ${difficulty === diff.value
                        ? "bg-primary/20 border-primary"
                        : "bg-secondary/30 border-border hover:border-primary/50"
                      }
                    `}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <p className={`font-semibold ${diff.color}`}>{diff.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{diff.description}</p>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Question Count Slider */}
            <div className="space-y-4">
              <label className="text-sm font-medium flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Brain size={16} />
                  Number of Questions
                </span>
                <span className="text-primary font-mono">{questionCount}</span>
              </label>
              <Slider
                value={[questionCount]}
                onValueChange={([value]) => setQuestionCount(value)}
                min={5}
                max={20}
                step={1}
                className="py-2"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>5</span>
                <span>20</span>
              </div>
            </div>

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/50 text-red-400"
                >
                  <AlertCircle size={16} />
                  <p className="text-sm">{error}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Generate Button */}
            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
              <Button
                onClick={handleGenerateQuiz}
                disabled={!isFormValid || loading}
                className="w-full py-6 text-lg gap-2"
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" size={20} />
                    Generating Quiz...
                  </>
                ) : (
                  <>
                    <Sparkles size={20} />
                    Generate AI Quiz
                  </>
                )}
              </Button>
            </motion.div>
          </div>
        </motion.div>

        {/* Tips Card */}
        <motion.div 
          variants={itemVariants}
          className="glass rounded-xl p-5 border border-border/30"
        >
          <h3 className="font-medium mb-3 flex items-center gap-2">
            <Sparkles size={16} className="text-yellow-400" />
            Quiz Tips
          </h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>• Select multiple topics for a comprehensive quiz</li>
            <li>• Start with Medium difficulty and adjust based on results</li>
            <li>• The AI adapts difficulty based on your performance</li>
            <li>• Review weak areas highlighted after each attempt</li>
          </ul>
        </motion.div>
      </motion.div>
    </AppLayout>
  );
}
