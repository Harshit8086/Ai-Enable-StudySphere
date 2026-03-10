// Mock data for the entire application
export const mockUser = {
  name: "Alex Chen",
  email: "alex@studysphere.io",
  level: 12,
  xp: 2450,
  xpToNextLevel: 3000,
  streak: 7,
  totalStudyHours: 156,
  joinedDate: "2025-09-15",
  avatar: "",
};

export interface Subject {
  id: string;
  name: string;
  color: string;
  progress: number;
  totalTopics: number;
  completedTopics: number;
  targetDate: string;
  studyHours: number;
}

export const mockSubjects: Subject[] = [
  { id: "1", name: "Machine Learning", color: "hsl(190, 90%, 50%)", progress: 72, totalTopics: 18, completedTopics: 13, targetDate: "2026-04-15", studyHours: 48 },
  { id: "2", name: "Data Structures", color: "hsl(270, 80%, 60%)", progress: 88, totalTopics: 15, completedTopics: 13, targetDate: "2026-03-20", studyHours: 35 },
  { id: "3", name: "React Advanced", color: "hsl(150, 80%, 50%)", progress: 45, totalTopics: 20, completedTopics: 9, targetDate: "2026-05-01", studyHours: 28 },
  { id: "4", name: "System Design", color: "hsl(30, 90%, 55%)", progress: 30, totalTopics: 12, completedTopics: 4, targetDate: "2026-06-10", studyHours: 18 },
  { id: "5", name: "TypeScript", color: "hsl(210, 85%, 55%)", progress: 92, totalTopics: 10, completedTopics: 9, targetDate: "2026-03-01", studyHours: 22 },
  { id: "6", name: "Python", color: "hsl(50, 85%, 55%)", progress: 60, totalTopics: 14, completedTopics: 8, targetDate: "2026-04-30", studyHours: 15 },
];

export interface Topic {
  id: string;
  subjectId: string;
  name: string;
  completed: boolean;
  difficulty: "easy" | "medium" | "hard";
  notes: string;
}

export const mockTopics: Topic[] = [
  { id: "t1", subjectId: "1", name: "Linear Regression", completed: true, difficulty: "easy", notes: "Basic supervised learning algorithm" },
  { id: "t2", subjectId: "1", name: "Neural Networks", completed: true, difficulty: "hard", notes: "Deep learning fundamentals" },
  { id: "t3", subjectId: "1", name: "Decision Trees", completed: true, difficulty: "medium", notes: "Tree-based classification" },
  { id: "t4", subjectId: "1", name: "CNNs", completed: false, difficulty: "hard", notes: "Convolutional neural networks for image processing" },
  { id: "t5", subjectId: "1", name: "NLP Basics", completed: false, difficulty: "medium", notes: "Natural language processing intro" },
  { id: "t6", subjectId: "2", name: "Arrays & Strings", completed: true, difficulty: "easy", notes: "" },
  { id: "t7", subjectId: "2", name: "Linked Lists", completed: true, difficulty: "medium", notes: "" },
  { id: "t8", subjectId: "2", name: "Trees & Graphs", completed: false, difficulty: "hard", notes: "BFS, DFS, shortest path" },
];

export const weeklyHours = [
  { day: "Mon", hours: 3.5 },
  { day: "Tue", hours: 2.0 },
  { day: "Wed", hours: 4.0 },
  { day: "Thu", hours: 1.5 },
  { day: "Fri", hours: 5.0 },
  { day: "Sat", hours: 3.0 },
  { day: "Sun", hours: 2.5 },
];

export const monthlyProgress = [
  { week: "W1", hours: 18 },
  { week: "W2", hours: 22 },
  { week: "W3", hours: 15 },
  { week: "W4", hours: 26 },
];

export interface Badge {
  id: string;
  name: string;
  icon: string;
  earned: boolean;
  description: string;
}

export const mockBadges: Badge[] = [
  { id: "b1", name: "First Step", icon: "🚀", earned: true, description: "Complete your first topic" },
  { id: "b2", name: "Week Warrior", icon: "🔥", earned: true, description: "7-day study streak" },
  { id: "b3", name: "Centurion", icon: "💯", earned: true, description: "100 hours of study" },
  { id: "b4", name: "Night Owl", icon: "🦉", earned: true, description: "Study past midnight" },
  { id: "b5", name: "Speed Learner", icon: "⚡", earned: false, description: "Complete 5 topics in one day" },
  { id: "b6", name: "Perfectionist", icon: "🎯", earned: false, description: "100% on any subject" },
];

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export const mockChatHistory: ChatMessage[] = [
  { id: "c1", role: "assistant", content: "Hello Alex! I'm your AI study assistant. I can see you've been making great progress in Machine Learning. Would you like me to suggest what to study next?", timestamp: new Date("2026-02-25T10:00:00") },
  { id: "c2", role: "user", content: "Yes! What should I focus on this week?", timestamp: new Date("2026-02-25T10:01:00") },
  { id: "c3", role: "assistant", content: "Based on your progress, I'd recommend focusing on CNNs in Machine Learning — it's your next uncompleted hard topic. Also, spend some time on Trees & Graphs in Data Structures since your exam is coming up. Aim for 3 hours on each this week.", timestamp: new Date("2026-02-25T10:01:30") },
];

export const studyLogs = [
  { subject: "Machine Learning", duration: 45, timestamp: new Date("2026-02-25T09:00:00") },
  { subject: "Data Structures", duration: 30, timestamp: new Date("2026-02-25T11:00:00") },
  { subject: "React Advanced", duration: 60, timestamp: new Date("2026-02-25T14:00:00") },
];
