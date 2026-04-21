import { useState, useEffect } from "react";
import { 
  Plus, 
  Search, 
  Calendar, 
  Clock, 
  ChevronRight, 
  MessageSquare, 
  Video, 
  Brain,
  Filter,
  MoreVertical,
  LayoutGrid,
  List as ListIcon,
  User,
  Trash2,
  AlertCircle,
  X,
  Sparkles,
  Zap,
  BookOpen
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import { aiTutorApi, aiCallApi } from "@/lib/api/tutorSession";
import { useAuth } from "@/context/AuthContext";

interface Tutor {
  id: string;
  name: string;
  emoji: string;
  instructions: string;
  description?: string;
}

interface Session {
  id: number;
  callId: string;
  title: string;
  tutorName: string;
  tutorType: string;
  startTime: string;
  status: string;
}

export default function MySessions() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [customTutors, setCustomTutors] = useState<Tutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // UI State
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [isNewSessionModalOpen, setIsNewSessionModalOpen] = useState(false);
  const [isNewTutorModalOpen, setIsNewTutorModalOpen] = useState(false);

  // New Tutor Form State
  const [newTutorName, setNewTutorName] = useState("");
  const [newTutorInstructions, setNewTutorInstructions] = useState("");
  const [newTutorEmoji, setNewTutorEmoji] = useState("🤖");

  // New Session Form State
  const [sessionTitle, setSessionTitle] = useState("");
  const [selectedTutorId, setSelectedTutorId] = useState<string>("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [sessionsRes, tutorsRes] = await Promise.all([
        aiCallApi.getHistory(),
        aiTutorApi.getAll()
      ]);
      setSessions(sessionsRes.data);
      setCustomTutors(tutorsRes.data);
      
      // Auto-select first tutor if available
      if (tutorsRes.data.length > 0 && !selectedTutorId) {
        setSelectedTutorId(tutorsRes.data[0].id);
      }
    } catch (err) {
      console.error("Failed to fetch data:", err);
      setError("Failed to load your tutoring sessions. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTutor = async () => {
    if (!newTutorName || !newTutorInstructions) return;
    
    try {
      await aiTutorApi.create({
        name: newTutorName,
        instructions: newTutorInstructions,
        emoji: newTutorEmoji
      });
      
      // Reset form and refresh
      setNewTutorName("");
      setNewTutorInstructions("");
      setNewTutorEmoji("🤖");
      setIsNewTutorModalOpen(false);
      fetchData();
    } catch (err) {
      console.error("Failed to create tutor:", err);
    }
  };

  const handleCreateSession = async () => {
    if (!sessionTitle || !selectedTutorId) return;

    const selectedTutor = customTutors.find(t => t.id === selectedTutorId);
    if (!selectedTutor) return;

    try {
      const res = await aiCallApi.startSession({
        title: sessionTitle,
        tutorName: selectedTutor.name,
        tutorType: "CUSTOM_TUTOR",
        aiInstructions: selectedTutor.instructions
      });

      if (res.data.callId) {
        navigate(`/ai-call/${res.data.callId}`);
      }
    } catch (err) {
      console.error("Failed to create session:", err);
    }
  };

  const filteredSessions = sessions.filter(s => 
    s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.tutorName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 px-2">
          <motion.div 
            initial={{ opacity: 0, x: -20 }} 
            animate={{ opacity: 1, x: 0 }}
            className="space-y-2"
          >
            <h1 className="text-4xl font-black tracking-tighter text-foreground flex items-center gap-3">
              AI Tutor <span className="gradient-text">Arena</span>
              <Sparkles className="text-primary animate-pulse" />
            </h1>
            <p className="text-muted-foreground font-medium text-lg">
              Create custom AI tutors and track your personalized learning journey.
            </p>
          </motion.div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsNewTutorModalOpen(true)}
              className="flex items-center gap-2 px-6 py-3.5 rounded-2xl glass-strong border border-white/10 hover:bg-white/5 transition-all font-black uppercase tracking-widest text-[11px] group"
            >
              <Plus size={16} className="text-primary group-hover:rotate-90 transition-transform" />
              Create AI Tutor
            </button>
            <button
              onClick={() => setIsNewSessionModalOpen(true)}
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-primary text-primary-foreground shadow-2xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all font-black uppercase tracking-widest text-[11px]"
            >
              <Video size={16} />
              New Session
            </button>
          </div>
        </div>

        {/* Tutors Section */}
        <div className="space-y-4 px-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black tracking-tight flex items-center gap-2">
              <User size={20} className="text-primary" />
              All Tutors
            </h2>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AnimatePresence>
              {customTutors.map((tutor) => (
                <motion.div
                  key={tutor.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="p-6 rounded-3xl glass-strong border border-white/5 hover:border-primary/30 transition-all group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="text-muted-foreground hover:text-red-500 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-3xl mb-4 group-hover:scale-110 transition-transform">
                    {tutor.emoji}
                  </div>
                  <h3 className="text-lg font-black tracking-tight mb-2">{tutor.name}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 font-medium">
                    {tutor.instructions}
                  </p>
                  <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary/60 flex items-center gap-1.5">
                      <Zap size={10} /> Specialized
                    </span>
                    <button 
                      onClick={() => {
                        setSessionTitle(`${tutor.name} Session`);
                        setSelectedTutorId(tutor.id);
                        setIsNewSessionModalOpen(true);
                      }}
                      className="text-xs font-black text-primary flex items-center gap-1 hover:gap-2 transition-all"
                    >
                      Start <ChevronRight size={14} />
                    </button>
                  </div>
                </motion.div>
              ))}
              
              {customTutors.length === 0 && !loading && (
                <div className="col-span-full py-12 text-center glass-strong rounded-[40px] border border-dashed border-white/10">
                  <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="text-muted-foreground" size={24} />
                  </div>
                  <p className="text-muted-foreground font-medium">No custom tutors yet. Create your first teacher to start sessions!</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Sessions Filter Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 glass-strong p-3 rounded-[32px] border border-white/10 mx-2">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input
              type="text"
              placeholder="Search sessions by title or tutor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border-none rounded-2xl py-3 pl-12 pr-4 text-sm font-medium focus:ring-2 focus:ring-primary/50 transition-all outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button className="p-3 rounded-2xl hover:bg-white/5 text-muted-foreground transition-all">
              <Filter size={20} />
            </button>
            <div className="w-[1px] h-8 bg-white/10 mx-1" />
            <div className="bg-white/5 rounded-2xl p-1 flex items-center">
              <button 
                onClick={() => setViewMode("grid")}
                className={`p-2 rounded-xl transition-all ${viewMode === "grid" ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"}`}
              >
                <LayoutGrid size={18} />
              </button>
              <button 
                onClick={() => setViewMode("list")}
                className={`p-2 rounded-xl transition-all ${viewMode === "list" ? "bg-primary text-primary-foreground shadow-lg" : "text-muted-foreground hover:text-foreground"}`}
              >
                <ListIcon size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Recent Sessions List */}
        <div className="space-y-4 px-2">
          <h2 className="text-xl font-black tracking-tight flex items-center gap-2">
            <Clock size={20} className="text-primary" />
            Recent History
          </h2>

          {!loading ? (
            <AnimatePresence mode="popLayout">
              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredSessions.map((session, i) => (
                    <SessionGridCard key={session.id} session={session} index={i} onClick={() => navigate(`/session/${session.callId}`)} />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredSessions.map((session, i) => (
                    <SessionListCard key={session.id} session={session} index={i} onClick={() => navigate(`/session/${session.callId}`)} />
                  ))}
                </div>
              )}

              {filteredSessions.length === 0 && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="py-20 text-center glass-strong rounded-[40px] border border-white/5"
                >
                  <div className="w-20 h-20 rounded-full bg-primary/5 flex items-center justify-center mx-auto mb-6">
                    <MessageSquare size={32} className="text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-black tracking-tight mb-2">No sessions found</h3>
                  <p className="text-muted-foreground font-medium max-w-sm mx-auto">
                    {searchQuery ? "Try searching for something else." : "Start your first learning session with an AI tutor today!"}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map(n => (
                <div key={n} className="h-64 rounded-[40px] glass-strong border border-white/5 animate-pulse" />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* New Tutor Modal */}
      <AnimatePresence>
        {isNewTutorModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setIsNewTutorModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl glass-strong border border-white/10 rounded-[48px] overflow-hidden shadow-2xl"
            >
              <div className="p-10 space-y-8">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h3 className="text-3xl font-black tracking-tighter">Create AI <span className="text-primary">Tutor</span></h3>
                    <p className="text-muted-foreground font-medium">Define how your custom tutor should behave.</p>
                  </div>
                  <button 
                    onClick={() => setIsNewTutorModalOpen(false)}
                    className="p-3 rounded-2xl hover:bg-white/5 text-muted-foreground hover:text-foreground transition-all"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[11px] font-black uppercase tracking-widest text-primary ml-1">Tutor Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g., Python Expert, Math Mentor..."
                      value={newTutorName}
                      onChange={(e) => setNewTutorName(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-lg font-bold outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <label className="text-[11px] font-black uppercase tracking-widest text-primary ml-1">Icon / Emoji</label>
                      <select 
                        value={newTutorEmoji}
                        onChange={(e) => setNewTutorEmoji(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-lg font-bold outline-none focus:ring-2 focus:ring-primary/50 transition-all appearance-none"
                      >
                        <option value="🤖">🤖 Robot</option>
                        <option value="🐍">🐍 Python</option>
                        <option value="☕">☕ Java</option>
                        <option value="⚛️">⚛️ React</option>
                        <option value="🧠">🧠 AI</option>
                        <option value="🎓">🎓 Professor</option>
                        <option value="🧪">🧪 Scientist</option>
                        <option value="📚">📚 Librarian</option>
                        <option value="🎨">🎨 Designer</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-[11px] font-black uppercase tracking-widest text-primary ml-1">Tutor Instructions</label>
                    <textarea 
                      placeholder="Explain how this tutor should answer. E.g., 'You are a patient Python teacher. Always give simple code examples and explain logic step-by-step.'"
                      rows={6}
                      value={newTutorInstructions}
                      onChange={(e) => setNewTutorInstructions(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-lg font-medium outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
                    />
                  </div>
                </div>

                <button 
                  onClick={handleCreateTutor}
                  className="w-full py-5 rounded-[28px] bg-primary text-primary-foreground font-black uppercase tracking-widest text-sm shadow-2xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Create Tutor Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New Session Modal */}
      <AnimatePresence>
        {isNewSessionModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setIsNewSessionModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl glass-strong border border-white/10 rounded-[48px] overflow-hidden shadow-2xl"
            >
              <div className="p-10 space-y-8">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h3 className="text-3xl font-black tracking-tighter">New <span className="text-primary">Session</span></h3>
                    <p className="text-muted-foreground font-medium">Configure your high-latency AI call.</p>
                  </div>
                  <button 
                    onClick={() => setIsNewSessionModalOpen(false)}
                    className="p-3 rounded-2xl hover:bg-white/5 text-muted-foreground hover:text-foreground transition-all"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[11px] font-black uppercase tracking-widest text-primary ml-1">Session Title</label>
                    <input 
                      type="text" 
                      placeholder="e.g., Python Classes, React Hooks..."
                      value={sessionTitle}
                      onChange={(e) => setSessionTitle(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-lg font-bold outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-[11px] font-black uppercase tracking-widest text-primary ml-1">Select AI Tutor</label>
                    <div className="grid grid-cols-1 gap-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                      {customTutors.map((tutor) => (
                        <button
                          key={tutor.id}
                          onClick={() => setSelectedTutorId(tutor.id)}
                          className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                            selectedTutorId === tutor.id 
                            ? "bg-primary/20 border-primary shadow-lg shadow-primary/10" 
                            : "bg-white/5 border-white/10 hover:border-white/20"
                          }`}
                        >
                          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-xl">
                            {tutor.emoji}
                          </div>
                          <div className="text-left">
                            <p className="font-black text-sm">{tutor.name}</p>
                            <p className="text-[10px] text-muted-foreground line-clamp-1">{tutor.instructions}</p>
                          </div>
                          {selectedTutorId === tutor.id && (
                            <div className="ml-auto w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                              <Plus className="text-black rotate-45" size={14} />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleCreateSession}
                  className="w-full py-5 rounded-[28px] bg-primary text-primary-foreground font-black uppercase tracking-widest text-sm shadow-2xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Start Live Experience
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}

function SessionGridCard({ session, index, onClick }: { session: Session, index: number, onClick: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onClick}
      className="group relative h-full flex flex-col rounded-[48px] glass-strong border border-white/5 p-8 transition-all hover:border-primary/40 hover:scale-[1.02] cursor-pointer shadow-xl overflow-hidden"
    >
      {/* Background Glow */}
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-primary/5 rounded-full blur-[80px] group-hover:bg-primary/10 transition-colors" />

      <div className="flex items-center justify-between mb-8 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-[22px] bg-white/5 border border-white/10 flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all">
            <Brain className="text-primary" size={24} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-primary/60">{session.tutorName}</p>
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-40">{format(new Date(session.startTime), 'MMM d, yyyy')}</p>
          </div>
        </div>
        <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border transition-colors ${
          session.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500 border-green-500/10' :
          session.status === 'PROCESSING' ? 'bg-blue-500/10 text-blue-500 border-blue-500/10' :
          'bg-primary/20 text-primary border-primary/20'
        }`}>
          {session.status}
        </div>
      </div>

      <div className="flex-1 space-y-4 relative z-10 mb-8">
        <h3 className="text-2xl font-black tracking-tight leading-tight group-hover:text-primary transition-colors">
          {session.title}
        </h3>
      </div>

      <div className="flex items-center justify-between pt-6 border-t border-white/5 relative z-10">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <MessageSquare size={16} />
            <span className="text-xs font-bold">Details</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Video size={16} />
            <span className="text-xs font-bold">Call</span>
          </div>
        </div>
        <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center group-hover:bg-primary group-hover:border-primary transition-all group-hover:translate-x-1">
          <ChevronRight size={20} className="group-hover:text-black transition-colors" />
        </div>
      </div>
    </motion.div>
  );
}

function SessionListCard({ session, index, onClick }: { session: Session, index: number, onClick: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onClick}
      className="group p-5 rounded-[32px] glass-strong border border-white/5 flex items-center justify-between hover:border-primary/40 hover:bg-white/5 cursor-pointer transition-all"
    >
      <div className="flex items-center gap-6">
        <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:scale-110 transition-all text-primary">
          <Brain size={28} />
        </div>
        <div>
          <h3 className="text-lg font-black tracking-tight group-hover:text-primary transition-colors">{session.title}</h3>
          <div className="flex items-center gap-4 mt-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-primary/60">{session.tutorName}</span>
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">
              <Calendar size={12} />
              {format(new Date(session.startTime), 'MMM d, yyyy')}
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-6">
        <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
          session.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500 border-green-500/10' :
          'bg-primary/20 text-primary border-primary/20'
        }`}>
          {session.status}
        </div>
        <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center group-hover:bg-primary group-hover:border-primary transition-all">
          <ChevronRight size={20} className="group-hover:text-black transition-colors" />
        </div>
      </div>
    </motion.div>
  );
}
