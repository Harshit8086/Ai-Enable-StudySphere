import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { TrendingUp, Target, Brain, AlertTriangle, Loader2 } from "lucide-react";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend, Filler } from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import AppLayout from "@/components/AppLayout";
import StatCard from "@/components/StatCard";
import { analyticsApi, DashboardData, SubjectMastery, PerformanceSummary, WeakTopics } from "@/lib/api/analytics";
import { sessionApi, WeeklyAnalytics, MonthlyAnalytics } from "@/lib/api/sessions";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend, Filler);

interface AnalyticsData {
  dashboard: DashboardData | null;
  weeklyAnalytics: WeeklyAnalytics | null;
  monthlyAnalytics: MonthlyAnalytics | null;
  subjectMastery: SubjectMastery | null;
  performanceSummary: PerformanceSummary | null;
  weakTopics: WeakTopics | null;
}

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyticsData>({
    dashboard: null,
    weeklyAnalytics: null,
    monthlyAnalytics: null,
    subjectMastery: null,
    performanceSummary: null,
    weakTopics: null,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [dashboard, weeklyAnalytics, monthlyAnalytics, subjectMastery, performanceSummary, weakTopics] = 
          await Promise.allSettled([
            analyticsApi.getDashboard(),
            sessionApi.getWeeklyAnalytics(),
            sessionApi.getMonthlyAnalytics(),
            analyticsApi.getSubjectMastery(),
            analyticsApi.getPerformanceSummary(),
            analyticsApi.getWeakTopics(),
          ]);

        setData({
          dashboard: dashboard.status === "fulfilled" ? dashboard.value.data : null,
          weeklyAnalytics: weeklyAnalytics.status === "fulfilled" ? weeklyAnalytics.value.data : null,
          monthlyAnalytics: monthlyAnalytics.status === "fulfilled" ? monthlyAnalytics.value.data : null,
          subjectMastery: subjectMastery.status === "fulfilled" ? subjectMastery.value.data : null,
          performanceSummary: performanceSummary.status === "fulfilled" ? performanceSummary.value.data : null,
          weakTopics: weakTopics.status === "fulfilled" ? weakTopics.value.data : null,
        });
      } catch (err) {
        setError("Failed to load analytics data");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const weeklyData = useMemo(() => {
    if (!data.weeklyAnalytics) return null;
    return {
      labels: data.weeklyAnalytics.dailyHours.map((d) => d.day),
      datasets: [{
        label: "Hours",
        data: data.weeklyAnalytics.dailyHours.map((d) => d.hours),
        backgroundColor: "hsl(190, 90%, 50%)",
        borderRadius: 6,
        borderSkipped: false,
      }],
    };
  }, [data.weeklyAnalytics]);

  const monthlyData = useMemo(() => {
    if (!data.monthlyAnalytics) return null;
    return {
      labels: data.monthlyAnalytics.weeklyHours.map((d) => d.week),
      datasets: [{
        label: "Hours",
        data: data.monthlyAnalytics.weeklyHours.map((d) => d.hours),
        borderColor: "hsl(270, 80%, 60%)",
        backgroundColor: "hsla(270, 80%, 60%, 0.1)",
        fill: true,
        tension: 0.4,
        pointBackgroundColor: "hsl(270, 80%, 60%)",
      }],
    };
  }, [data.monthlyAnalytics]);

  const chartOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false }, ticks: { color: "hsl(220, 10%, 55%)" } },
      y: { grid: { color: "hsl(225, 15%, 16%)" }, ticks: { color: "hsl(220, 10%, 55%)" } },
    },
  };

  const weakTopicCount = data.subjectMastery?.subjects.reduce((acc, s) => {
    return acc + (s.totalTopics - s.completedTopics);
  }, 0) ?? 0;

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
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-muted-foreground text-sm mt-1">Track your learning performance</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Focus Score" 
            value={data.dashboard?.focusScore ? `${Math.round(data.dashboard.focusScore)}%` : "0%"} 
            subtitle="Keep it up!" 
            icon={<Target size={20} />} 
          />
          <StatCard 
            title="Weekly Avg" 
            value={data.dashboard?.weeklyHours ? `${data.dashboard.weeklyHours.toFixed(1)}h` : "0h"} 
            subtitle={data.performanceSummary?.weeklyAverageHours ? `+${data.performanceSummary.weeklyAverageHours.toFixed(1)}h vs last week` : "Start studying"} 
            icon={<TrendingUp size={20} />} 
            glowClass="glow-purple" 
          />
          <StatCard 
            title="Topics Mastered" 
            value={data.performanceSummary?.topicsMastered?.toString() || "0"} 
            subtitle={`Out of ${data.performanceSummary?.totalTopics || 0} total`} 
            icon={<Brain size={20} />} 
          />
          <StatCard 
            title="Weak Areas" 
            value={weakTopicCount.toString()} 
            subtitle="Need attention" 
            icon={<AlertTriangle size={20} />} 
            glowClass="glow-purple" 
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-strong rounded-xl p-5 border border-border/50">
            <h3 className="font-semibold text-foreground mb-4">Weekly Progress</h3>
            <div className="h-[240px]">
              {weeklyData ? <Bar data={weeklyData} options={chartOpts} /> : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  No weekly data available
                </div>
              )}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-strong rounded-xl p-5 border border-border/50">
            <h3 className="font-semibold text-foreground mb-4">Monthly Trend</h3>
            <div className="h-[240px]">
              {monthlyData ? <Line data={monthlyData} options={chartOpts} /> : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  No monthly data available
                </div>
              )}
            </div>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-strong rounded-xl p-5 border border-border/50">
          <h3 className="font-semibold text-foreground mb-4">Subject Mastery Heatmap</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {data.subjectMastery?.subjects.map((subject) => {
              const mastery = subject.mastery || 0;
              const ratio = 1 - (mastery / 100);
              return (
                <div 
                  key={subject.id} 
                  className="rounded-lg p-4 text-center"
                  style={{ 
                    backgroundColor: subject.color 
                      ? `${subject.color}${Math.round(ratio * 40 + 10).toString(16).padStart(2, '0')}` 
                      : undefined 
                  }}
                >
                  <p className="text-sm font-medium text-foreground">{subject.name}</p>
                  <p className="text-2xl font-bold mt-1" style={{ color: subject.color || "inherit" }}>
                    {Math.round(mastery)}%
                  </p>
                  <p className="text-xs text-muted-foreground">mastery</p>
                </div>
              );
            })}
            {(!data.subjectMastery || data.subjectMastery.subjects.length === 0) && (
              <p className="col-span-full text-center text-muted-foreground py-8">
                No subjects found. Create a subject to see your progress.
              </p>
            )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-strong rounded-xl p-5 border border-border/50">
          <h3 className="font-semibold text-foreground mb-4">Performance Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
            <div className="p-4">
              <p className="text-3xl font-bold gradient-text">
                {data.performanceSummary?.totalStudyHours?.toFixed(1) || "0"}h
              </p>
              <p className="text-sm text-muted-foreground mt-1">Total Study Time</p>
            </div>
            <div className="p-4">
              <p className="text-3xl font-bold gradient-text">
                {data.performanceSummary?.averageCompletion?.toFixed(0) || "0"}%
              </p>
              <p className="text-sm text-muted-foreground mt-1">Average Completion</p>
            </div>
            <div className="p-4">
              <p className="text-3xl font-bold gradient-text">
                {data.performanceSummary?.topicsPerWeek?.toFixed(1) || "0"}
              </p>
              <p className="text-sm text-muted-foreground mt-1">Topics Per Week</p>
            </div>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
}
