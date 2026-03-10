import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Clock, Flame, Zap, BookOpen } from "lucide-react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from "chart.js";
import { Pie, Bar } from "react-chartjs-2";
import AppLayout from "@/components/AppLayout";
import StatCard from "@/components/StatCard";
import StudySphere3D from "@/components/StudySphere3D";
import { analyticsApi, sessionApi, DashboardData, WeeklyAnalytics } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

interface SubjectData {
  id: number;
  name: string;
  color: string;
  progress: number;
  completedTopics: number;
  totalTopics: number;
  studyHours: number;
}

const COLORS = [
  "hsl(190, 90%, 50%)",
  "hsl(270, 80%, 60%)",
  "hsl(150, 80%, 50%)",
  "hsl(30, 90%, 55%)",
  "hsl(210, 85%, 55%)",
  "hsl(50, 85%, 55%)",
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [weeklyData, setWeeklyData] = useState<WeeklyAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashboardRes, weeklyRes] = await Promise.all([
          analyticsApi.getDashboard(),
          sessionApi.getWeeklyAnalytics(),
        ]);
        setDashboardData(dashboardRes.data);
        setWeeklyData(weeklyRes.data);
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
        setError("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const subjects: SubjectData[] = dashboardData?.subjects || [];

  const pieData = useMemo(() => ({
    labels: subjects.map((s) => s.name),
    datasets: [{
      data: subjects.map((s) => s.studyHours),
      backgroundColor: subjects.map((s) => s.color || COLORS[subjects.indexOf(s) % COLORS.length]),
      borderWidth: 0,
    }],
  }), [subjects]);

  const barData = useMemo(() => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const dailyHours = weeklyData?.dailyHours || [];
    const hoursMap = Object.fromEntries(dailyHours.map(d => [d.day, d.hours]));
    
    return {
      labels: days,
      datasets: [{
        label: "Hours",
        data: days.map(day => hoursMap[day] || 0),
        backgroundColor: "hsl(190, 90%, 50%)",
        borderRadius: 6,
        borderSkipped: false,
      }],
    };
  }, [weeklyData]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: "hsl(220, 10%, 55%)" } },
      y: { grid: { color: "hsl(225, 15%, 16%)" }, ticks: { color: "hsl(220, 10%, 55%)" } },
    },
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-bold text-foreground">
            Welcome back, <span className="gradient-text">{user?.name || "Student"}</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Here's your study progress overview</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Hours" 
            value={`${(dashboardData?.totalStudyHours || 0).toFixed(1)}h`} 
            subtitle={`${(dashboardData?.weeklyHours || 0).toFixed(1)}h this week`} 
            icon={<Clock size={20} />} 
          />
          <StatCard 
            title="Current Streak" 
            value={`${dashboardData?.streakCount || 0} days`} 
            subtitle="Keep it up!" 
            icon={<Flame size={20} />} 
            glowClass="glow-purple" 
          />
          <StatCard 
            title="XP Points" 
            value={(dashboardData?.xpPoints || 0).toLocaleString()} 
            subtitle={`Level ${dashboardData?.level || 1}`} 
            icon={<Zap size={20} />} 
          />
          <StatCard 
            title="Subjects" 
            value={subjects.length} 
            subtitle={`${subjects.filter(s => s.progress >= 80).length} near completion`} 
            icon={<BookOpen size={20} />} 
            glowClass="glow-purple" 
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-strong rounded-xl overflow-hidden border border-border/50 h-[400px]"
        >
          <StudySphere3D />
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-strong rounded-xl p-5 border border-border/50"
          >
            <h3 className="font-semibold text-foreground mb-4">Subject Distribution</h3>
            <div className="h-[240px] flex items-center justify-center">
              {subjects.length > 0 ? (
                <Pie data={pieData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "right", labels: { color: "hsl(220, 10%, 55%)", padding: 12, font: { size: 11 } } } } }} />
              ) : (
                <p className="text-muted-foreground">No subjects yet</p>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-strong rounded-xl p-5 border border-border/50"
          >
            <h3 className="font-semibold text-foreground mb-4">Weekly Study Hours</h3>
            <div className="h-[240px]">
              <Bar data={barData} options={chartOptions} />
            </div>
          </motion.div>
        </div>

        <div>
          <h3 className="font-semibold text-foreground mb-4">Subject Progress</h3>
          {subjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjects.map((subject, i) => (
                <motion.div
                  key={subject.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * i }}
                  className="glass-strong rounded-xl p-5 border border-border/50 hover:scale-[1.02] transition-transform"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: subject.color || COLORS[i % COLORS.length] }} />
                    <span className="font-medium text-foreground">{subject.name}</span>
                    <span className="ml-auto text-sm text-primary font-mono">{Math.round(subject.progress)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${subject.progress}%` }}
                      transition={{ delay: 0.3 + 0.1 * i, duration: 0.8, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: subject.color || COLORS[i % COLORS.length] }}
                    />
                  </div>
                  <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                    <span>{subject.completedTopics}/{subject.totalTopics} topics</span>
                    <span>{subject.studyHours.toFixed(1)}h logged</span>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="glass-strong rounded-xl p-8 border border-border/50 text-center">
              <p className="text-muted-foreground">No subjects yet. Create your first subject to get started!</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
