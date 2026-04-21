import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Play, Pause, RotateCcw, Clock, Plus } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { subjectApi, sessionApi, Subject, StudySession } from "@/lib/api";

const PRESET_DURATIONS = [
  { label: "15 min", value: 15 },
  { label: "25 min", value: 25 },
  { label: "30 min", value: 30 },
  { label: "45 min", value: 45 },
  { label: "60 min", value: 60 },
  { label: "90 min", value: 90 },
];

export default function TimerPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [duration, setDuration] = useState(25);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [customDuration, setCustomDuration] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionStartTime = useRef<Date | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (subjects.length > 0 && !selectedSubject) {
      setSelectedSubject(subjects[0].id);
    }
  }, [subjects, selectedSubject]);

  const fetchData = async () => {
    try {
      const [subjectsRes, sessionsRes] = await Promise.all([
        subjectApi.getAll(),
        sessionApi.getAll(),
      ]);
      setSubjects(subjectsRes.data);
      setSessions(sessionsRes.data);
    } catch (error) {
      console.error("Failed to fetch data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    } else if (timeLeft === 0 && isRunning) {
      handleSessionComplete();
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, timeLeft]);

  const handleSessionComplete = async () => {
    if (selectedSubject && sessionStartTime.current) {
      const durationMinutes = Math.round((Date.now() - sessionStartTime.current.getTime()) / 60000);
      if (durationMinutes > 0) {
        try {
          await sessionApi.save(selectedSubject, durationMinutes);
          await fetchData();
        } catch (error) {
          console.error("Failed to save session:", error);
        }
      }
    }
    setIsRunning(false);
    setTimeLeft(duration * 60);
  };

  const handleSetDuration = (minutes: number) => {
    if (!isRunning) {
      setDuration(minutes);
      setTimeLeft(minutes * 60);
      setShowCustomInput(false);
      setCustomDuration("");
    }
  };

  const handleCustomDuration = () => {
    const mins = parseInt(customDuration);
    if (!isNaN(mins) && mins > 0 && mins <= 180) {
      setDuration(mins);
      setTimeLeft(mins * 60);
      setShowCustomInput(false);
      setCustomDuration("");
    }
  };

  const progress = ((duration * 60 - timeLeft) / (duration * 60)) * 100;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const circumference = 2 * Math.PI * 120;
  const strokeDashoffset = circumference - (progress / 100) * circumference;
  const subject = subjects.find((s) => s.id === selectedSubject);

  const reset = () => { 
    setIsRunning(false); 
    setTimeLeft(duration * 60); 
    sessionStartTime.current = null;
  };

  const toggleTimer = () => {
    if (!isRunning) {
      sessionStartTime.current = new Date();
    }
    setIsRunning(!isRunning);
  };

  const todaySessions = sessions.filter(s => {
    const sessionDate = new Date(s.sessionDate).toDateString();
    return sessionDate === new Date().toDateString();
  });

  const totalTodayMinutes = todaySessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const getSubjectColor = (subjectId: number) => {
    const subject = subjects.find(s => s.id === subjectId);
    return subject?.color || "#00d4ff";
  };

  const getSubjectName = (subjectId: number) => {
    const subject = subjects.find(s => s.id === subjectId);
    return subject?.name || "Study Session";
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
      <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6 lg:space-y-8 px-2 sm:px-4">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Study Timer</h1>
          <p className="text-muted-foreground text-sm mt-1">Focus on your study sessions</p>
        </div>

        {/* Subject Selection - Horizontal scroll on mobile */}
        <div className="overflow-x-auto scrollbar-hide pb-2 -mx-2 px-2">
          <div className="flex gap-2 flex-nowrap min-w-max">
            {subjects.map((s) => (
              <button
                key={s.id}
                onClick={() => { if (!isRunning) setSelectedSubject(s.id); }}
                className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  selectedSubject === s.id 
                    ? "bg-primary/10 text-primary" 
                    : "glass-strong text-muted-foreground hover:text-foreground"
                }`}
              >
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                <span className="hidden sm:inline">{s.name}</span>
              </button>
            ))}
          </div>
          {subjects.length === 0 && (
            <p className="text-muted-foreground text-sm">No subjects yet. Create a subject first!</p>
          )}
        </div>

        {/* Duration Selection */}
        <div className="glass-strong rounded-xl p-3 sm:p-5 border border-border/50">
          <div className="flex items-center gap-2 mb-3 sm:mb-4">
            <Clock size={18} className="text-primary flex-shrink-0" />
            <h3 className="font-semibold text-foreground text-sm sm:text-base">Select Duration</h3>
          </div>
          <div className="flex gap-1.5 sm:gap-2 flex-wrap mb-2 sm:mb-3">
            {PRESET_DURATIONS.map((preset) => (
              <button
                key={preset.value}
                onClick={() => handleSetDuration(preset.value)}
                disabled={isRunning}
                className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                  duration === preset.value && !showCustomInput
                    ? "gradient-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-50"
                }`}
              >
                {preset.label}
              </button>
            ))}
            <button
              onClick={() => setShowCustomInput(!showCustomInput)}
              disabled={isRunning}
              className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all flex items-center gap-1 ${
                showCustomInput
                  ? "gradient-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-50"
              }`}
            >
              <Plus size={14} className="sm:w-4 sm:h-4" /> 
              <span className="hidden sm:inline">Custom</span>
            </button>
          </div>
          {showCustomInput && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="flex items-center gap-2 sm:gap-3"
            >
              <input
                type="number"
                min="1"
                max="180"
                value={customDuration}
                onChange={(e) => setCustomDuration(e.target.value)}
                placeholder="Minutes (1-180)"
                className="flex-1 px-3 sm:px-4 py-2 rounded-lg bg-secondary text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary text-sm sm:text-base"
              />
              <button
                onClick={handleCustomDuration}
                className="px-3 sm:px-4 py-2 rounded-lg gradient-primary text-primary-foreground font-medium text-sm sm:text-base"
              >
                Set
              </button>
            </motion.div>
          )}
        </div>

        {/* Timer Display - Responsive sizing */}
        <div className="flex justify-center py-2 sm:py-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative w-[200px] h-[200px] sm:w-[260px] sm:h-[260px] lg:w-[280px] lg:h-[280px]"
          >
            <svg className="w-full h-full -rotate-90" viewBox="0 0 260 260">
              <circle cx="130" cy="130" r="120" fill="none" stroke="hsl(225, 15%, 16%)" strokeWidth="6" />
              <circle
                cx="130" cy="130" r="120" fill="none"
                stroke={subject?.color || "hsl(190, 90%, 50%)"}
                strokeWidth="6" strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-1000"
                style={{ filter: `drop-shadow(0 0 8px ${subject?.color || "hsl(190, 90%, 50%)"})` }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
              <span className="text-4xl sm:text-5xl lg:text-6xl font-bold font-mono text-foreground">
                {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
              </span>
              <span className="text-xs sm:text-sm text-muted-foreground mt-1 truncate max-w-[150px] sm:max-w-none">{subject?.name}</span>
              <span className="text-xs text-muted-foreground mt-0.5 sm:mt-1">{duration} min session</span>
            </div>
          </motion.div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3 sm:gap-4 lg:gap-6">
          <button 
            onClick={reset} 
            disabled={!isRunning && timeLeft === duration * 60} 
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full glass-strong flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
          >
            <RotateCcw size={18} className="sm:w-20" />
          </button>
          <button
            onClick={toggleTimer}
            disabled={!selectedSubject}
            className="w-14 h-14 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-full gradient-primary flex items-center justify-center text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isRunning ? (
              <Pause size={20} className="sm:w-24 lg:w-28" />
            ) : (
              <Play size={20} className="ml-0.5 sm:w-24 lg:w-28" />
            )}
          </button>
          <div className="w-10 h-10 sm:w-12 sm:h-12" />
        </div>
        {!selectedSubject && (
          <p className="text-center text-xs sm:text-sm text-muted-foreground">Select a subject to start the timer</p>
        )}

        {/* Today's Summary - Responsive grid */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:gap-4">
          <div className="glass-strong rounded-lg sm:rounded-xl p-2 sm:p-4 border border-border/50 text-center">
            <p className="text-xl sm:text-2xl lg:text-3xl font-bold gradient-text">{todaySessions.length}</p>
            <p className="text-[10px] sm:text-sm text-muted-foreground">Sessions</p>
          </div>
          <div className="glass-strong rounded-lg sm:rounded-xl p-2 sm:p-4 border border-border/50 text-center">
            <p className="text-xl sm:text-2xl lg:text-3xl font-bold gradient-text">{totalTodayMinutes}</p>
            <p className="text-[10px] sm:text-sm text-muted-foreground">Minutes</p>
          </div>
          <div className="glass-strong rounded-lg sm:rounded-xl p-2 sm:p-4 border border-border/50 text-center col-span-3 sm:col-span-1">
            <p className="text-xl sm:text-2xl lg:text-3xl font-bold gradient-text">
              {Math.floor(totalTodayMinutes / 60)}h {totalTodayMinutes % 60}m
            </p>
            <p className="text-[10px] sm:text-sm text-muted-foreground">Total Time</p>
          </div>
        </div>

        {/* Today's Study Log */}
        <div className="glass-strong rounded-xl p-3 sm:p-5 border border-border/50">
          <h3 className="font-semibold text-foreground mb-3 sm:mb-4 text-sm sm:text-base">Today's Study Log</h3>
          {todaySessions.length > 0 ? (
            <div className="space-y-2 sm:space-y-3 max-h-[200px] sm:max-h-[300px] overflow-y-auto">
              {todaySessions.map((log) => (
                <div key={log.id} className="flex items-center justify-between text-xs sm:text-sm">
                  <div className="flex items-center gap-2 truncate flex-1 mr-2">
                    <div 
                      className="w-2 h-2 rounded-full flex-shrink-0" 
                      style={{ backgroundColor: getSubjectColor(log.subjectId) }}
                    />
                    <span className="text-foreground truncate">
                      {getSubjectName(log.subjectId)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
                    <span className="text-muted-foreground">{log.durationMinutes} min</span>
                    <span className="text-muted-foreground font-mono text-[10px] sm:text-xs hidden sm:block">
                      {new Date(log.sessionDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-xs sm:text-sm">No sessions today. Start a timer to begin!</p>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
