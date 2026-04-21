import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Calendar,
    Clock,
    User,
    FileText,
    Brain,
    Sparkles,
    ArrowLeft,
    ChevronRight,
    MessageSquare,
    BookOpen,
    BarChart
} from "lucide-react";
import { motion } from "framer-motion";
import AppLayout from "@/components/AppLayout";
import { tutorSessionApi, TutorSessionDto } from "@/lib/api/tutorSession";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

export default function SessionDetails() {
    const { callId } = useParams();
    const navigate = useNavigate();
    const [session, setSession] = useState<TutorSessionDto | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (callId) {
            fetchSession();
        }
    }, [callId]);

    const fetchSession = async () => {
        try {
            // Find session by callId (using getAll then filtering as a simple strategy if no specific getByCallId exists)
            // Or better, if callId is actually the numeric ID, use getById.
            // In App.tsx: path="/meetings/:callId"
            // Usually callId is a UUID string. Let's assume the backend handles it or we filter.
            const res = await tutorSessionApi.getAll();
            const found = res.data.find(s => s.aiCallSessionId === callId || s.id.toString() === callId);
            if (found) {
                setSession(found);
            }
        } catch (err) {
            console.error("Failed to fetch session detail", err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <AppLayout>
                <div className="h-[60vh] flex items-center justify-center">
                    <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
            </AppLayout>
        );
    }

    if (!session) {
        return (
            <AppLayout>
                <div className="h-[60vh] flex flex-col items-center justify-center gap-6">
                    <div className="w-20 h-20 rounded-3xl bg-neutral-900 flex items-center justify-center border border-white/5">
                        <FileText size={40} className="text-neutral-500" />
                    </div>
                    <div className="text-center space-y-2">
                        <h2 className="text-2xl font-black tracking-tight">Session not found</h2>
                        <p className="text-muted-foreground font-medium">We couldn't locate the details for this session.</p>
                    </div>
                    <Button variant="outline" onClick={() => navigate('/meetings')} className="rounded-2xl font-bold px-8 py-6">
                        Back to My Sessions
                    </Button>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <div className="max-w-6xl mx-auto space-y-12">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                    <div className="space-y-6">
                        <motion.button
                            whileHover={{ x: -4 }}
                            onClick={() => navigate('/meetings')}
                            className="flex items-center gap-2 text-primary font-black uppercase tracking-widest text-[10px]"
                        >
                            <ArrowLeft size={14} />
                            All Sessions
                        </motion.button>
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                                    session.status === 'COMPLETED' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                    session.status === 'PROCESSING' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20 animate-pulse' :
                                    'bg-primary/10 text-primary border-primary/20'
                                }`}>
                                    {session.status}
                                </span>
                                <div className="text-muted-foreground flex items-center gap-2 text-xs font-bold">
                                    <Calendar size={14} />
                                    {format(new Date(session.createdAt), 'MMMM d, yyyy')}
                                </div>
                            </div>
                            <h1 className="text-5xl lg:text-6xl font-black tracking-tighter leading-[0.9]">{session.title}</h1>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 bg-muted/30 p-2 rounded-[32px] border border-border/50">
                        <div className="w-14 h-14 rounded-3xl bg-primary/10 flex items-center justify-center border border-primary/20">
                            <User className="text-primary" size={24} />
                        </div>
                        <div className="pr-12">
                            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">AI Tutor</p>
                            <h3 className="text-lg font-black tracking-tight">{session.tutorName}</h3>
                        </div>
                    </div>
                </div>

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    <div className="lg:col-span-2 space-y-10">
                        {/* Summary Card */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-10 rounded-[48px] glass-strong border border-white/10 space-y-8"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20 text-purple-500">
                                    <Sparkles size={24} />
                                </div>
                                <h2 className="text-2xl font-black tracking-tight">Session Summary</h2>
                            </div>
                            <div className="prose prose-invert max-w-none">
                                <p className="text-xl font-medium leading-relaxed text-muted-foreground italic">
                                    {session.summary || "Summary is being generated based on your transcript. This usually takes a few minutes after the session ends."}
                                </p>
                            </div>
                        </motion.div>

                        {/* Transcript Section */}
                        <div className="space-y-6">
                            <div className="flex items-center justify-between px-4">
                                <div className="flex items-center gap-3">
                                    <MessageSquare className="text-primary" size={20} />
                                    <h2 className="text-xl font-black tracking-tight">Full Transcript</h2>
                                </div>
                                <Button variant="ghost" size="sm" className="font-bold text-xs uppercase tracking-widest rounded-xl">Copy Transcript</Button>
                            </div>
                            <div className="p-8 rounded-[48px] bg-muted/20 border border-border/50 font-medium text-lg leading-relaxed text-muted-foreground/80 max-h-[500px] overflow-y-auto custom-scrollbar">
                                {session.transcript || "Conversation transcript will appear here once processed."}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-10">
                        {/* Stats/Briefing */}
                        <div className="p-8 rounded-[40px] bg-primary/5 border border-primary/10 space-y-8">
                            <div className="flex items-center gap-4">
                                <BarChart className="text-primary" size={20} />
                                <h3 className="font-black uppercase tracking-widest text-sm">Session Stats</h3>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-3xl bg-background/40 border border-white/5 space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Duration</p>
                                    <p className="text-lg font-black tracking-tight text-primary">{session.duration || "0m"}</p>
                                </div>
                                <div className="p-4 rounded-3xl bg-background/40 border border-white/5 space-y-1">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">Flow</p>
                                    <p className="text-lg font-black tracking-tight text-primary">High</p>
                                </div>
                            </div>
                        </div>

                        {/* Key Concepts */}
                        <div className="p-8 rounded-[40px] glass-strong border border-white/10 space-y-8">
                            <div className="flex items-center gap-4">
                                <Brain className="text-primary" size={20} />
                                <h3 className="font-black uppercase tracking-widest text-sm">Key Concepts</h3>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {session.concepts ? session.concepts.split(',').map((concept, i) => (
                                    <span key={i} className="px-4 py-2 rounded-2xl bg-white/5 border border-white/10 text-xs font-bold hover:bg-white/10 transition-colors cursor-default">
                                        {concept.trim()}
                                    </span>
                                )) : (
                                    <p className="text-xs text-muted-foreground font-medium italic">Processing key topics...</p>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="space-y-3">
                            <Button variant="outline" className="w-full py-8 rounded-[32px] font-black uppercase tracking-widest text-xs gap-3">
                                <BookOpen size={16} />
                                Create Quiz from Session
                            </Button>
                            <Button className="w-full py-8 rounded-[32px] font-black uppercase tracking-widest text-xs gap-3">
                                <ArrowLeft className="rotate-180" size={16} />
                                Start Similar Session
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
