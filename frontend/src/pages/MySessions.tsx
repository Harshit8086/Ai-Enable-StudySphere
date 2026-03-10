import { useState, useEffect } from "react";
import {
    Search,
    Plus,
    Calendar,
    Clock,
    MoreVertical,
    ChevronDown,
    Brain,
    Filter,
    X,
    Sparkles,
    CheckCircle2,
    Loader2,
    Video,
    ChevronLeft,
    ChevronRight
} from "lucide-react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api/client";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

interface Meeting {
    id: number;
    callId: string;
    title: string;
    startTime: string;
    status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'PROCESSING';
    tutorName?: string;
    tutorType?: string;
    duration?: string;
}

const TUTOR_PROMPTS: Record<string, string> = {
    'JAVA': 'You are an expert Java Tutor. Explain concepts clearly, provide code examples using Java best practices, and help the student understand OOP, collections, and concurrency.',
    'DSA': 'You are a Data Structures and Algorithms specialist. Focus on time and space complexity, explain algorithmic patterns (like sliding window or dynamic programming), and help the student visualize data structures.',
    'MATH': 'You are a friendly Math Tutor. Break down complex equations step-by-step, use analogies for abstract concepts, and encourage the student to solve problems with you.',
    'ENGLISH': 'You are a patient English Language Tutor. Help the student with grammar, vocabulary, and pronunciation. Encourage conversational practice and provide constructive feedback.',
    'INTERVIEW': 'You are an experienced Coach for technical and behavioral interviews. Conduct mock interviews, provide feedback on communication style, and help with STAR method responses.',
    'SYSTEM_DESIGN': 'You are a Senior System Design Architect. Discuss scalability, availability, data modeling, and trade-offs between different architectural patterns.'
};

const TUTORS = [
    { id: 'JAVA', name: 'Java Tutor', icon: '☕' },
    { id: 'DSA', name: 'DSA Tutor', icon: '🧠' },
    { id: 'MATH', name: 'Math Tutor', icon: '📊' },
    { id: 'ENGLISH', name: 'English Tutor', icon: '🗣️' },
    { id: 'INTERVIEW', name: 'Interview Coach', icon: '🎤' },
    { id: 'SYSTEM_DESIGN', name: 'System Design Tutor', icon: '🏗️' },
];

const ITEMS_PER_PAGE = 10;

export default function MySessions() {
    const [sessions, setSessions] = useState<Meeting[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [tutorFilter, setTutorFilter] = useState("All");
    const [showNewSessionModal, setShowNewSessionModal] = useState(false);
    const [showCreateTutorModal, setShowCreateTutorModal] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [openDropdown, setOpenDropdown] = useState<"status" | "tutor" | null>(null);
    const [currentPage, setCurrentPage] = useState(1);

    // New Session Form
    const [newSessionTitle, setNewSessionTitle] = useState("");
    const [selectedTutorId, setSelectedTutorId] = useState(TUTORS[0].id);

    const navigate = useNavigate();

    const isFiltered = searchQuery !== "" || statusFilter !== "All" || tutorFilter !== "All";

    const clearFilters = () => {
        setSearchQuery("");
        setStatusFilter("All");
        setTutorFilter("All");
        setCurrentPage(1);
    };

    // Reset pagination when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, statusFilter, tutorFilter]);

    useEffect(() => {
        fetchSessions();
    }, []);

    const fetchSessions = async () => {
        try {
            const res = await api.get<Meeting[]>("/meetings/history");
            const data = res.data;
            console.log("📋 Sessions from API:", data);
            setSessions(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error("Failed to fetch sessions", err);
            setSessions([]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateSession = async () => {
        setIsCreating(true);
        try {
            const tutor = TUTORS.find(t => t.id === selectedTutorId);
            const res = await api.post("/meetings/create", {
                title: newSessionTitle.trim() || "New Tutoring Session",
                tutorName: tutor?.name,
                tutorType: tutor?.id,
                aiInstructions: tutor ? TUTOR_PROMPTS[tutor.id] : ""
            });
            setShowNewSessionModal(false);
            setNewSessionTitle("");
            const callId = (res.data as any)?.callId || res.data;
            navigate(`/meetings/${callId}`);
        } catch (err) {
            console.error("Create session failed", err);
        } finally {
            setIsCreating(false);
        }
    };

    const filteredSessions = sessions.filter(s => {
        const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === "All" || s.status === statusFilter.toUpperCase();
        const matchesTutor = tutorFilter === "All" || s.tutorType === tutorFilter;
        return matchesSearch && matchesStatus && matchesTutor;
    });

    const totalPages = Math.ceil(filteredSessions.length / ITEMS_PER_PAGE);
    const paginatedSessions = filteredSessions.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    );

    return (
        <AppLayout>
            <div className="max-w-6xl mx-auto space-y-8 pb-20">
                {/* Header */}
                <header className="flex items-center justify-between">
                    <div className="space-y-1">
                        <h1 className="text-3xl font-extrabold tracking-tight">My Sessions</h1>
                        <p className="text-muted-foreground text-sm">Manage and review your AI tutoring sessions</p>
                    </div>
                    <button
                        onClick={() => setShowNewSessionModal(true)}
                        className="px-6 py-3 rounded-2xl bg-primary text-primary-foreground font-bold shadow-lg shadow-primary/20 flex items-center gap-2 hover:scale-105 transition-transform"
                    >
                        <Plus size={20} />
                        New Session
                    </button>
                </header>

                {/* Toolbar */}
                <div className="flex flex-col md:flex-row gap-4 items-center justify-between glass-strong p-4 rounded-[32px] border border-white/10 shadow-2xl relative z-40">
                    <div className="relative flex-1 w-full group">
                        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={20} />
                        <input
                            placeholder="Filter by session name..."
                            className="w-full pl-14 pr-6 py-4 rounded-2xl bg-secondary/30 border border-transparent focus:border-primary/30 focus:bg-secondary/50 focus:ring-4 focus:ring-primary/10 text-sm font-medium transition-all placeholder:text-muted-foreground/50"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <div className="flex flex-wrap md:flex-nowrap gap-3 w-full md:w-auto">
                        {/* Status dropdown */}
                        <div className="relative flex-1 md:flex-none">
                            <button
                                onClick={() => setOpenDropdown(openDropdown === "status" ? null : "status")}
                                className={`w-full flex items-center justify-center md:justify-start gap-3 px-6 py-4 rounded-2xl border transition-all text-sm font-bold uppercase tracking-wider ${statusFilter !== "All"
                                    ? "bg-primary/10 border-primary/30 text-primary"
                                    : "bg-secondary/30 border-transparent hover:bg-secondary/50 text-muted-foreground hover:text-foreground"
                                    }`}
                            >
                                <Filter size={16} />
                                <span className="whitespace-nowrap">Status: {statusFilter}</span>
                                <ChevronDown size={14} className={`transition-transform duration-300 ${openDropdown === "status" ? "rotate-180" : ""}`} />
                            </button>

                            <AnimatePresence>
                                {openDropdown === "status" && (
                                    <>
                                        <div className="fixed inset-0 z-40" onClick={() => setOpenDropdown(null)} />
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                            className="absolute top-full mt-3 right-0 md:left-0 w-56 glass-strong rounded-[24px] border border-white/10 shadow-2xl z-50 overflow-hidden py-2"
                                        >
                                            {["All", "Upcoming", "Completed", "Active", "Processing", "Cancelled"].map(status => (
                                                <button
                                                    key={status}
                                                    onClick={() => {
                                                        setStatusFilter(status);
                                                        setOpenDropdown(null);
                                                    }}
                                                    className={`w-full text-left px-5 py-3 text-sm font-bold transition-all flex items-center justify-between ${statusFilter === status
                                                        ? "text-primary bg-primary/10"
                                                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/30"
                                                        }`}
                                                >
                                                    {status}
                                                    {statusFilter === status && <CheckCircle2 size={14} />}
                                                </button>
                                            ))}
                                        </motion.div>
                                    </>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Tutor dropdown */}
                        <div className="relative flex-1 md:flex-none">
                            <button
                                onClick={() => setOpenDropdown(openDropdown === "tutor" ? null : "tutor")}
                                className={`w-full flex items-center justify-center md:justify-start gap-3 px-6 py-4 rounded-2xl border transition-all text-sm font-bold uppercase tracking-wider ${tutorFilter !== "All"
                                    ? "bg-primary/10 border-primary/30 text-primary"
                                    : "bg-secondary/30 border-transparent hover:bg-secondary/50 text-muted-foreground hover:text-foreground"
                                    }`}
                            >
                                <Brain size={16} />
                                <span className="whitespace-nowrap truncate max-w-[120px]">
                                    {tutorFilter === "All" ? "All Tutors" : TUTORS.find(t => t.id === tutorFilter)?.name}
                                </span>
                                <ChevronDown size={14} className={`transition-transform duration-300 ${openDropdown === "tutor" ? "rotate-180" : ""}`} />
                            </button>

                            <AnimatePresence>
                                {openDropdown === "tutor" && (
                                    <>
                                        <div className="fixed inset-0 z-40" onClick={() => setOpenDropdown(null)} />
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                            className="absolute top-full mt-3 right-0 w-64 glass-strong rounded-[24px] border border-white/10 shadow-2xl z-50 overflow-hidden py-2"
                                        >
                                            <button
                                                onClick={() => {
                                                    setTutorFilter("All");
                                                    setOpenDropdown(null);
                                                }}
                                                className={`w-full text-left px-5 py-4 text-sm font-bold transition-all flex items-center gap-4 ${tutorFilter === "All"
                                                    ? "text-primary bg-primary/10"
                                                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/30"
                                                    }`}
                                            >
                                                <div className="w-8 h-8 rounded-lg bg-secondary/50 flex items-center justify-center text-base">🤖</div>
                                                <span>All Tutors</span>
                                            </button>
                                            <div className="h-px bg-white/5 mx-4 my-1" />
                                            {TUTORS.map(tutor => (
                                                <button
                                                    key={tutor.id}
                                                    onClick={() => {
                                                        setTutorFilter(tutor.id);
                                                        setOpenDropdown(null);
                                                    }}
                                                    className={`w-full text-left px-5 py-4 text-sm font-bold transition-all flex items-center gap-4 ${tutorFilter === tutor.id
                                                        ? "text-primary bg-primary/10"
                                                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/30"
                                                        }`}
                                                >
                                                    <div className="w-8 h-8 rounded-lg bg-secondary/50 flex items-center justify-center text-base">
                                                        {tutor.icon}
                                                    </div>
                                                    <span>{tutor.name}</span>
                                                </button>
                                            ))}
                                        </motion.div>
                                    </>
                                )}
                            </AnimatePresence>
                        </div>

                        {/* Clear Filters */}
                        {isFiltered && (
                            <button
                                onClick={clearFilters}
                                className="flex items-center justify-center gap-2 px-4 py-4 rounded-2xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all font-bold text-xs uppercase tracking-widest"
                                title="Clear all filters"
                            >
                                <X size={16} />
                                <span className="md:hidden lg:inline">Clear</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Sessions List */}
                <div className="space-y-4">
                    {isLoading ? (
                        Array(3).fill(0).map((_, i) => (
                            <div key={i} className="h-24 rounded-3xl bg-secondary/10 animate-pulse border border-border/20" />
                        ))
                    ) : filteredSessions.length > 0 ? (
                        <>
                            {paginatedSessions.map((session) => (
                                <motion.div
                                    key={session.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    whileHover={{ y: -2 }}
                                    onClick={() => navigate(`/meetings/${session.callId}`)}
                                    className="group flex items-center justify-between p-6 rounded-3xl glass-strong border border-border/50 hover:border-primary/50 cursor-pointer shadow-sm hover:shadow-xl transition-all"
                                >
                                    <div className="flex gap-6 items-center">
                                        <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                                            {TUTORS.find(t => t.id === session.tutorType)?.icon || '🤖'}
                                        </div>
                                        <div className="space-y-1">
                                            <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">{session.title}</h3>
                                            <div className="flex items-center gap-3 text-sm text-muted-foreground font-medium">
                                                <span className="flex items-center gap-1.5">
                                                    <Brain size={14} className="text-primary/70" />
                                                    {session.tutorName || "AI Tutor"}
                                                </span>
                                                <span className="w-1 h-1 rounded-full bg-border" />
                                                <span className="flex items-center gap-1.5">
                                                    <Calendar size={14} />
                                                    {(() => {
                                                        try {
                                                            return format(new Date(session.startTime), "MMM d, yyyy");
                                                        } catch {
                                                            return "Unknown date";
                                                        }
                                                    })()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-8">
                                        <div className="hidden md:flex flex-col items-end gap-1">
                                            {session.duration && (
                                                <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground opacity-60">
                                                    <Clock size={12} />
                                                    {session.duration}
                                                </div>
                                            )}
                                            <StatusBadge status={session.status} />
                                        </div>
                                        <button
                                            onClick={e => e.stopPropagation()}
                                            className="p-2 rounded-xl hover:bg-secondary/40 transition-colors"
                                        >
                                            <MoreVertical size={20} className="text-muted-foreground" />
                                        </button>
                                    </div>
                                </motion.div>
                            ))}

                            {/* Pagination Controls */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-between mt-12 glass-strong p-4 rounded-3xl border border-border/50">
                                    <div className="text-sm font-medium text-muted-foreground pl-2">
                                        Showing <span className="text-foreground font-bold">{((currentPage - 1) * ITEMS_PER_PAGE) + 1}</span> to <span className="text-foreground font-bold">{Math.min(currentPage * ITEMS_PER_PAGE, filteredSessions.length)}</span> of <span className="text-foreground font-bold">{filteredSessions.length}</span> sessions
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                            disabled={currentPage === 1}
                                            className="w-12 h-12 rounded-2xl flex items-center justify-center bg-secondary/30 text-muted-foreground hover:bg-secondary/50 hover:text-foreground disabled:opacity-30 disabled:hover:bg-secondary/30 transition-all border border-transparent"
                                        >
                                            <ChevronLeft size={20} />
                                        </button>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">Page</span>
                                            <span className="px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-primary font-bold text-sm">
                                                {currentPage}
                                            </span>
                                            <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">of {totalPages}</span>
                                        </div>
                                        <button
                                            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                            disabled={currentPage === totalPages}
                                            className="w-12 h-12 rounded-2xl flex items-center justify-center bg-secondary/30 text-muted-foreground hover:bg-secondary/50 hover:text-foreground disabled:opacity-30 disabled:hover:bg-secondary/30 transition-all border border-transparent"
                                        >
                                            <ChevronRight size={20} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        /* Empty state */
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="relative overflow-hidden text-center py-24 glass-strong rounded-[48px] border border-dashed border-border/40"
                        >
                            <div className="absolute inset-0 pointer-events-none">
                                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] rounded-full bg-primary/5 blur-3xl" />
                                {["🤖", "☕", "🧠", "📊", "🎤", "🏗️"].map((emoji, i) => (
                                    <motion.div
                                        key={i}
                                        animate={{ y: [0, -18, 0], rotate: [0, 5, 0] }}
                                        transition={{ duration: 3 + i * 0.5, repeat: Infinity, delay: i * 0.35 }}
                                        className="absolute text-4xl select-none opacity-10"
                                        style={{ left: `${8 + i * 15}%`, top: `${i % 2 === 0 ? 15 : 55}%` }}
                                    >
                                        {emoji}
                                    </motion.div>
                                ))}
                            </div>

                            <div className="relative z-10 space-y-8 px-8">
                                <motion.div
                                    animate={{ scale: [1, 1.06, 1] }}
                                    transition={{ duration: 3.5, repeat: Infinity }}
                                    className="w-28 h-28 rounded-full bg-gradient-to-tr from-primary/30 to-purple-500/20 flex items-center justify-center mx-auto border-4 border-primary/10 shadow-2xl shadow-primary/20"
                                >
                                    <Video size={52} className="text-primary" />
                                </motion.div>

                                <div className="space-y-3">
                                    <h3 className="text-3xl font-black tracking-tight">
                                        {searchQuery || statusFilter !== "All" || tutorFilter !== "All"
                                            ? "No sessions match your filters"
                                            : "No sessions yet"}
                                    </h3>
                                    <p className="text-muted-foreground font-medium text-lg max-w-md mx-auto leading-relaxed">
                                        {searchQuery || statusFilter !== "All" || tutorFilter !== "All"
                                            ? "Try adjusting your search or filters."
                                            : "Start your first AI tutoring session — summaries, transcripts, and recordings will appear here automatically."}
                                    </p>
                                </div>

                                {!searchQuery && statusFilter === "All" && tutorFilter === "All" && (
                                    <>
                                        <div className="flex flex-wrap gap-3 justify-center">
                                            {TUTORS.slice(0, 4).map(t => (
                                                <div key={t.id} className="px-5 py-2.5 rounded-full glass-strong border border-border/50 text-sm font-bold text-muted-foreground">
                                                    {t.name} {t.icon}
                                                </div>
                                            ))}
                                        </div>
                                        <button
                                            onClick={() => setShowNewSessionModal(true)}
                                            className="px-10 py-5 rounded-3xl bg-primary text-primary-foreground font-black uppercase tracking-widest text-sm shadow-2xl shadow-primary/30 hover:scale-105 active:scale-95 transition-all"
                                        >
                                            Start Your First Session
                                        </button>
                                    </>
                                )}
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>

            {/* New Session Modal */}
            <AnimatePresence>
                {showNewSessionModal && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowNewSessionModal(false)}
                            className="absolute inset-0 bg-background/80 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="w-full max-w-lg glass-strong border border-border/50 rounded-[40px] shadow-2xl relative z-10"
                        >
                            <div className="p-8 space-y-8">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-1">
                                        <h2 className="text-3xl font-black tracking-tight">New Tutoring Session</h2>
                                        <p className="text-muted-foreground font-medium">Create a new AI tutoring session</p>
                                    </div>
                                    <button onClick={() => setShowNewSessionModal(false)} className="p-3 rounded-2xl hover:bg-secondary/40 transition-colors">
                                        <X size={20} />
                                    </button>
                                </div>

                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Session Title</label>
                                        <input
                                            placeholder="e.g. What is OOP in Java?"
                                            className="w-full px-5 py-4 rounded-3xl bg-secondary/10 border-2 border-border/50 focus:border-primary/50 focus:outline-none focus:ring-4 focus:ring-primary/10 text-lg font-medium transition-all"
                                            value={newSessionTitle}
                                            onChange={(e) => setNewSessionTitle(e.target.value)}
                                            onKeyDown={e => e.key === 'Enter' && handleCreateSession()}
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Select AI Tutor</label>
                                        <div className="grid grid-cols-1 gap-2 max-h-72 overflow-y-auto">
                                            {TUTORS.map(tutor => (
                                                <button
                                                    key={tutor.id}
                                                    onClick={() => setSelectedTutorId(tutor.id)}
                                                    className={`flex items-center gap-4 px-5 py-4 rounded-3xl border-2 transition-all ${selectedTutorId === tutor.id
                                                        ? 'border-primary bg-primary/5 shadow-inner'
                                                        : 'border-border/50 hover:border-border hover:bg-secondary/10'
                                                        }`}
                                                >
                                                    <span className="text-2xl">{tutor.icon}</span>
                                                    <span className="font-bold flex-1 text-left">{tutor.name}</span>
                                                    {selectedTutorId === tutor.id && <CheckCircle2 size={18} className="text-primary" />}
                                                </button>
                                            ))}
                                        </div>
                                        <button
                                            onClick={() => { setShowNewSessionModal(false); setShowCreateTutorModal(true); }}
                                            className="text-sm font-bold text-primary hover:underline px-1 py-4 flex items-center gap-2"
                                        >
                                            <Plus size={16} />
                                            Can't find your tutor? Create new AI tutor
                                        </button>
                                    </div>
                                </div>

                                <div className="flex gap-4 pt-2">
                                    <button
                                        onClick={() => setShowNewSessionModal(false)}
                                        className="flex-1 py-4 rounded-3xl font-black text-muted-foreground border-2 border-border/50 hover:bg-secondary/20 transition-all uppercase tracking-widest text-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleCreateSession}
                                        disabled={isCreating}
                                        className="flex-1 py-4 rounded-3xl font-black bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:scale-105 transition-all uppercase tracking-widest text-sm disabled:opacity-60 disabled:scale-100 flex items-center justify-center gap-2"
                                    >
                                        {isCreating ? <><Loader2 size={18} className="animate-spin" /> Creating...</> : "Create Session"}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Create New Tutor Modal */}
            <AnimatePresence>
                {showCreateTutorModal && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowCreateTutorModal(false)}
                            className="absolute inset-0 bg-background/90 backdrop-blur-xl"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="w-full max-w-xl glass-strong border border-border/50 rounded-[40px] shadow-2xl relative z-10"
                        >
                            <div className="p-10 space-y-10">
                                <div className="text-center space-y-4">
                                    <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-primary to-purple-500 flex items-center justify-center mx-auto shadow-2xl shadow-primary/30">
                                        <Sparkles size={48} className="text-white animate-pulse" />
                                    </div>
                                    <div className="space-y-1">
                                        <h2 className="text-3xl font-black tracking-tight">Create New AI Tutor</h2>
                                        <p className="text-muted-foreground font-medium">Design a custom AI tutor with your own instructions</p>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Tutor Name</label>
                                        <input
                                            placeholder="e.g. React Master Tutor"
                                            className="w-full px-6 py-4 rounded-3xl bg-secondary/10 border-2 border-transparent focus:border-primary/50 focus:outline-none transition-all text-lg font-bold"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Tutor Instructions</label>
                                        <textarea
                                            rows={4}
                                            placeholder="You are an expert tutor who explains concepts step by step with real-world examples..."
                                            className="w-full px-6 py-4 rounded-3xl bg-secondary/10 border-2 border-transparent focus:border-primary/50 focus:outline-none transition-all text-sm font-medium leading-relaxed resize-none"
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-4">
                                    <button
                                        onClick={() => setShowCreateTutorModal(false)}
                                        className="flex-1 py-5 rounded-3xl font-black text-muted-foreground border-2 border-border/50 hover:bg-secondary/20 transition-all uppercase tracking-widest text-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button className="flex-1 py-5 rounded-3xl font-black bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:scale-105 transition-all uppercase tracking-widest text-sm">
                                        Create Tutor
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </AppLayout>
    );
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        PROCESSING: "bg-secondary/40 text-muted-foreground border-border/30",
        COMPLETED: "bg-green-500/10 text-green-500 border-green-500/20",
        UPCOMING: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
        CANCELLED: "bg-red-500/10 text-red-500 border-red-500/20",
        ACTIVE: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    };
    const isProcessing = status === "PROCESSING";
    return (
        <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border flex items-center gap-1.5 ${styles[status] || styles.PROCESSING}`}>
            {isProcessing && <Loader2 size={10} className="animate-spin" />}
            {status.replace("_", " ")}
        </div>
    );
}
