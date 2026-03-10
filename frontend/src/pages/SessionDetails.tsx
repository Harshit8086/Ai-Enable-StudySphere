import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
    Video,
    FileText,
    ListChecks,
    MessageSquare,
    Play,
    Download,
    Share2,
    ChevronRight,
    Clock,
    Sparkles,
    Search,
    BookOpen,
    Camera,
    Loader2,
    AlertTriangle,
    X
} from "lucide-react";
import AppLayout from "@/components/AppLayout";
import api from "@/lib/api/client";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

interface Meeting {
    id: number;
    callId: string;
    title: string;
    startTime: string;
    status: 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    tutorName?: string;
    tutorType?: string;
    transcript?: string;
    summary?: string;
    recordingUrl?: string;
    keyConcepts?: string[];
    quizQuestions?: string[];
}

export default function SessionDetails() {
    const { callId } = useParams();
    const [session, setSession] = useState<Meeting | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'summary' | 'concepts' | 'transcript' | 'quiz'>('summary');
    const [transcriptSearch, setTranscriptSearch] = useState("");
    const [isCancelling, setIsCancelling] = useState(false);
    const [showCancelConfirm, setShowCancelConfirm] = useState(false);
    const navigate = useNavigate();

    const handleCancelSession = async () => {
        setIsCancelling(true);
        try {
            await api.delete(`/meetings/${callId}`);
            navigate('/meetings');
        } catch (err) {
            console.error("Cancel session failed", err);
            setIsCancelling(false);
            setShowCancelConfirm(false);
        }
    };

    useEffect(() => {
        const fetchSession = async () => {
            if (!callId) {
                setSession(null);
                setIsLoading(false);
                return;
            }
            try {
                const res = await api.get<Meeting>(`/meetings/${callId}`);
                setSession(res.data || null);
            } catch (err) {
                console.error("Fetch session failed:", err);
                setSession(null);
            } finally {
                setIsLoading(false);
            }
        };
        fetchSession();
    }, [callId]);

    if (isLoading) return (
        <AppLayout>
            <div className="animate-pulse space-y-4 pt-10 px-6 max-w-5xl mx-auto">
                <div className="h-10 w-2/3 bg-secondary rounded-lg" />
                <div className="h-64 bg-secondary rounded-3xl" />
            </div>
        </AppLayout>
    );

    if (!session) return (
        <AppLayout>
            <div className="text-center py-20 space-y-4">
                <p className="text-2xl font-black">Session not found.</p>
                <button onClick={() => navigate('/meetings')} className="text-primary font-bold underline">
                    Back to My Sessions
                </button>
            </div>
        </AppLayout>
    );

    const isCompleted = session.status === 'COMPLETED';

    // Filter transcript lines by search
    const transcriptLines = session.transcript
        ? session.transcript.split("\n").filter(Boolean)
        : [];
    const filteredLines = transcriptSearch.trim()
        ? transcriptLines.filter(l => l.toLowerCase().includes(transcriptSearch.toLowerCase()))
        : transcriptLines;

    return (
        <AppLayout>
            <div className="max-w-6xl mx-auto space-y-8 pb-20">
                {/* Breadcrumbs */}
                <nav className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                    <Link to="/meetings" className="hover:text-primary transition-colors">My Sessions</Link>
                    <ChevronRight size={14} />
                    <span className="text-foreground font-bold truncate max-w-[200px]">{session.title}</span>
                </nav>

                {!isCompleted ? (
                    /* Not Started / Upcoming State */
                    <div className="flex flex-col items-center justify-center py-24 glass-strong rounded-[40px] border border-border/50 space-y-8 text-center px-6">
                        <div className="relative">
                            <div className="w-48 h-48 rounded-full bg-primary/5 flex items-center justify-center animate-pulse">
                                <Video size={80} className="text-primary/20" />
                            </div>
                            <motion.div
                                animate={{ y: [0, -10, 0] }}
                                transition={{ duration: 3, repeat: Infinity }}
                                className="absolute -top-4 -right-4 w-16 h-16 rounded-2xl glass-strong border border-primary/20 flex items-center justify-center shadow-xl"
                            >
                                <Sparkles className="text-primary" size={32} />
                            </motion.div>
                        </div>

                        <div className="space-y-2 max-w-md">
                            <h2 className="text-4xl font-black tracking-tight">Not started yet</h2>
                            <p className="text-muted-foreground font-medium leading-relaxed">
                                Once you start this tutoring session, a summary and transcript will appear here.
                            </p>
                        </div>

                        <div className="flex gap-4 w-full max-w-sm">
                            <button
                                onClick={() => setShowCancelConfirm(true)}
                                className="flex-1 py-4 rounded-3xl border-2 border-red-500/40 text-red-500 font-black uppercase tracking-widest text-xs hover:bg-red-500/10 transition-all"
                            >
                                Cancel Session
                            </button>
                            <button
                                onClick={() => navigate(`/lobby/${session.callId}`)}
                                className="flex-1 py-4 rounded-3xl bg-primary text-primary-foreground font-black uppercase tracking-widest text-xs shadow-lg shadow-primary/20 hover:scale-105 transition-all flex items-center justify-center gap-2"
                            >
                                <Camera size={18} />
                                Start Session
                            </button>
                        </div>
                    </div>
                ) : (
                    /* Completed Session Results */
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
                        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                            <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                    <h1 className="text-4xl font-black tracking-tight">{session.title}</h1>
                                    <span className="px-3 py-1 rounded-full bg-green-500/10 text-green-500 text-[10px] font-black uppercase tracking-widest border border-green-500/20">
                                        Completed
                                    </span>
                                </div>
                                <div className="flex items-center gap-4 text-muted-foreground">
                                    <span className="flex items-center gap-1.5 text-sm font-bold">
                                        <Clock size={16} className="text-primary" />
                                        {format(new Date(session.startTime), "MMMM d, yyyy • h:mm a")}
                                    </span>
                                    <span className="w-1.5 h-1.5 rounded-full bg-border" />
                                    <span className="flex items-center gap-1.5 text-sm font-bold">
                                        <Sparkles size={16} className="text-primary" />
                                        {session.tutorName || "AI Tutor"}
                                    </span>
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <button className="p-3.5 rounded-2xl glass-strong border border-border/50 hover:bg-secondary/30 transition-all text-muted-foreground">
                                    <Share2 size={20} />
                                </button>
                                <button className="px-8 py-3.5 rounded-2xl bg-primary text-primary-foreground font-black uppercase tracking-widest text-xs shadow-lg shadow-primary/20 flex items-center gap-2 hover:scale-105 transition-all">
                                    <Download size={20} />
                                    Export Summary
                                </button>
                            </div>
                        </header>

                        {/* Video Recording */}
                        <div className="relative aspect-video rounded-[40px] overflow-hidden glass-strong border border-border/50 shadow-2xl group">
                            {session.recordingUrl ? (
                                <video src={session.recordingUrl} controls className="w-full h-full object-cover" />
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-secondary/10 backdrop-blur-sm">
                                    <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform shadow-2xl shadow-primary/30">
                                        <Play size={40} fill="currentColor" className="ml-2" />
                                    </div>
                                    <div className="mt-6 space-y-1 text-center">
                                        <p className="font-black uppercase tracking-widest text-sm">Recording Processing</p>
                                        <p className="text-xs text-muted-foreground font-medium">Will be available shortly</p>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Tabs */}
                        <div className="space-y-8">
                            <div className="flex gap-8 border-b border-border/30 overflow-x-auto scrollbar-hide">
                                <TabButton active={activeTab === 'summary'} onClick={() => setActiveTab('summary')} icon={<FileText size={18} />} label="Session Summary" />
                                <TabButton active={activeTab === 'concepts'} onClick={() => setActiveTab('concepts')} icon={<Sparkles size={18} />} label="Key Concepts" />
                                <TabButton active={activeTab === 'transcript'} onClick={() => setActiveTab('transcript')} icon={<MessageSquare size={18} />} label="Transcript" />
                                <TabButton active={activeTab === 'quiz'} onClick={() => setActiveTab('quiz')} icon={<ListChecks size={18} />} label="Practice Quiz" />
                            </div>

                            <div className="min-h-[400px]">
                                {/* ── SUMMARY TAB ── */}
                                {activeTab === 'summary' && (
                                    <div className="glass-strong rounded-[40px] p-10 border border-border/50 space-y-6 animate-in fade-in slide-in-from-bottom-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                                <FileText size={20} />
                                            </div>
                                            <h3 className="text-2xl font-black tracking-tight">Tutor Summary</h3>
                                        </div>
                                        {session.summary ? (
                                            <div className="prose prose-invert max-w-none text-muted-foreground leading-relaxed font-medium whitespace-pre-wrap">
                                                {session.summary}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center py-16 space-y-4 text-center">
                                                <Loader2 size={40} className="text-primary animate-spin" />
                                                <p className="font-bold text-muted-foreground">Summary is being generated...</p>
                                                <p className="text-xs text-muted-foreground/60 font-medium">This usually takes 1–2 minutes after your session ends.</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* ── KEY CONCEPTS TAB ── */}
                                {activeTab === 'concepts' && (
                                    <div className="animate-in fade-in slide-in-from-bottom-4">
                                        {session.keyConcepts && session.keyConcepts.length > 0 ? (
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                                {session.keyConcepts.map((concept, i) => (
                                                    <div key={i} className="glass-strong p-8 rounded-[32px] border border-border/50 hover:border-primary/50 transition-all group">
                                                        <div className="w-12 h-12 rounded-2xl bg-secondary/30 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                                            <BookOpen size={24} className="text-primary" />
                                                        </div>
                                                        <h4 className="text-xl font-bold">{concept}</h4>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center py-24 space-y-4 text-center glass-strong rounded-[40px] border border-border/50">
                                                <Loader2 size={40} className="text-primary animate-spin" />
                                                <p className="font-bold text-muted-foreground">Key concepts are being extracted...</p>
                                                <p className="text-xs text-muted-foreground/60 font-medium">Check back in a minute.</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* ── TRANSCRIPT TAB ── */}
                                {activeTab === 'transcript' && (
                                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                                        <div className="relative">
                                            <Search size={20} className="absolute left-6 top-1/2 -translate-y-1/2 text-muted-foreground" />
                                            <input
                                                placeholder="Search for words in the conversation..."
                                                value={transcriptSearch}
                                                onChange={e => setTranscriptSearch(e.target.value)}
                                                className="w-full pl-14 pr-6 py-5 rounded-3xl glass-strong border border-border/50 focus:outline-none focus:ring-4 focus:ring-primary/20 font-medium"
                                            />
                                        </div>
                                        <div className="glass-strong rounded-[40px] p-10 border border-border/50 max-h-[600px] overflow-y-auto scrollbar-hide space-y-8">
                                            {filteredLines.length > 0 ? (
                                                filteredLines.map((line, i) => (
                                                    <div key={i} className="flex gap-6">
                                                        <span className="text-[10px] font-black text-muted-foreground/40 tabular-nums mt-1.5 uppercase tracking-wide shrink-0">
                                                            {String(i + 1).padStart(2, '0')}
                                                        </span>
                                                        <p className="text-md text-foreground/80 leading-relaxed font-medium">{line}</p>
                                                    </div>
                                                ))
                                            ) : transcriptSearch ? (
                                                <div className="text-center py-20 space-y-4">
                                                    <Search size={48} className="mx-auto text-muted-foreground/20" />
                                                    <p className="text-muted-foreground font-bold">No results for "{transcriptSearch}"</p>
                                                </div>
                                            ) : (
                                                <div className="text-center py-20 space-y-4">
                                                    <Loader2 size={48} className="mx-auto text-primary animate-spin" />
                                                    <p className="text-muted-foreground font-bold">Transcript is being generated...</p>
                                                    <p className="text-xs text-muted-foreground/60 font-medium">This usually takes 1–2 minutes after your session ends.</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* ── QUIZ TAB ── */}
                                {activeTab === 'quiz' && (
                                    <div className="glass-strong rounded-[40px] p-10 border border-border/50 space-y-8 animate-in fade-in slide-in-from-bottom-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center text-orange-500">
                                                    <ListChecks size={20} />
                                                </div>
                                                <h3 className="text-2xl font-black tracking-tight">Practice Quiz</h3>
                                            </div>
                                            {session.quizQuestions && session.quizQuestions.length > 0 && (
                                                <button className="px-6 py-2.5 rounded-2xl bg-primary text-primary-foreground text-xs font-black uppercase tracking-widest shadow-lg shadow-primary/20">
                                                    Take Quiz
                                                </button>
                                            )}
                                        </div>
                                        {session.quizQuestions && session.quizQuestions.length > 0 ? (
                                            <div className="space-y-6">
                                                {session.quizQuestions.map((q, i) => (
                                                    <div key={i} className="p-6 rounded-3xl bg-secondary/10 border border-border/20 flex gap-4">
                                                        <span className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-black shrink-0">{i + 1}</span>
                                                        <p className="font-bold text-foreground/90">{q}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center py-16 space-y-4 text-center">
                                                <Loader2 size={40} className="text-primary animate-spin" />
                                                <p className="font-bold text-muted-foreground">Generating your practice quiz...</p>
                                                <p className="text-xs text-muted-foreground/60 font-medium">Questions will be ready shortly after summary generation.</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Cancel Session Confirmation Modal */}
            <AnimatePresence>
                {showCancelConfirm && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => !isCancelling && setShowCancelConfirm(false)}
                            className="absolute inset-0 bg-background/80 backdrop-blur-md"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9, y: 20 }}
                            className="relative z-10 w-full max-w-md glass-strong border border-red-500/20 rounded-[40px] p-10 text-center space-y-8 shadow-2xl"
                        >
                            <button
                                onClick={() => setShowCancelConfirm(false)}
                                disabled={isCancelling}
                                className="absolute top-6 right-6 p-2 rounded-xl hover:bg-secondary/40 transition-colors text-muted-foreground"
                            >
                                <X size={18} />
                            </button>

                            <div className="w-20 h-20 rounded-full bg-red-500/10 border-2 border-red-500/20 flex items-center justify-center mx-auto">
                                <AlertTriangle size={40} className="text-red-500" />
                            </div>

                            <div className="space-y-3">
                                <h2 className="text-2xl font-black tracking-tight">Cancel this session?</h2>
                                <p className="text-muted-foreground font-medium leading-relaxed">
                                    <span className="text-foreground font-bold">"{session?.title}"</span> will be marked as cancelled and moved to your session history.
                                </p>
                            </div>

                            <div className="flex gap-4">
                                <button
                                    onClick={() => setShowCancelConfirm(false)}
                                    disabled={isCancelling}
                                    className="flex-1 py-4 rounded-3xl border-2 border-border/50 font-black text-muted-foreground uppercase tracking-widest text-sm hover:bg-secondary/20 transition-all disabled:opacity-50"
                                >
                                    Keep Session
                                </button>
                                <button
                                    onClick={handleCancelSession}
                                    disabled={isCancelling}
                                    className="flex-1 py-4 rounded-3xl bg-red-500 text-white font-black uppercase tracking-widest text-sm shadow-lg shadow-red-500/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-60 disabled:scale-100 flex items-center justify-center gap-2"
                                >
                                    {isCancelling
                                        ? <><Loader2 size={16} className="animate-spin" /> Cancelling...</>
                                        : "Yes, Cancel"}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </AppLayout>
    );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
    return (
        <button
            onClick={onClick}
            className={`pb-6 text-sm font-black uppercase tracking-widest flex items-center gap-3 transition-all relative whitespace-nowrap ${active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}
        >
            {icon}
            {label}
            {active && (
                <motion.div
                    layoutId="tab-active"
                    className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-full"
                />
            )}
        </button>
    );
}
