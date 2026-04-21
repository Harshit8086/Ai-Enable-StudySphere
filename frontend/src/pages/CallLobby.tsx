import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Mic,
    MicOff,
    Video,
    VideoOff,
    PhoneCall,
    ArrowLeft,
    Shield,
    Waves,
    Settings
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/lib/api/client";
import { Button } from "@/components/ui/button";

interface SessionInfo {
    callId: string;
    title: string;
    tutorName?: string;
}

export default function CallLobby() {
    const { callId } = useParams();
    const navigate = useNavigate();
    const [isMicOn, setIsMicOn] = useState(true);
    const [isCamOn, setIsCamOn] = useState(true);
    const [session, setSession] = useState<SessionInfo | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSession();
    }, [callId]);

    const fetchSession = async () => {
        try {
            const res = await api.get<SessionInfo>(`/meetings/${callId}`);
            if (res.data) {
                setSession(res.data);
            }
        } catch (err) {
            console.error("Failed to fetch session", err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="h-screen bg-neutral-950 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-muted-foreground font-black uppercase tracking-widest text-xs">Preparing Arena...</span>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-neutral-950 text-white flex flex-col items-center justify-center p-6 overflow-hidden select-none">
            {/* Background Effects */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[120px] opacity-20" />
                <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[100px] opacity-10" />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative z-10 w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-12 items-center"
            >
                {/* Left: Video Preview */}
                <div className="space-y-6">
                    <div className="relative aspect-video rounded-[40px] bg-neutral-900 border border-white/5 shadow-2xl overflow-hidden group">
                        {isCamOn ? (
                            <div className="w-full h-full bg-neutral-800 flex items-center justify-center">
                                <Video size={64} className="text-primary/20" />
                                <div className="absolute bottom-6 left-6 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10">
                                    <div className="w-2 h-2 rounded-full bg-green-500" />
                                    <span className="text-[10px] font-black uppercase tracking-widest">Live Preview</span>
                                </div>
                            </div>
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                                <div className="w-20 h-20 rounded-full bg-neutral-800 flex items-center justify-center border border-white/5">
                                    <VideoOff size={32} className="text-neutral-500" />
                                </div>
                                <span className="text-xs font-black uppercase tracking-widest text-neutral-500">Camera is off</span>
                            </div>
                        )}

                        {/* Control Overlays */}
                        <div className="absolute bottom-6 right-6 flex items-center gap-3">
                            <button
                                onClick={() => setIsMicOn(!isMicOn)}
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${isMicOn ? "bg-white/10 hover:bg-white/20 text-white" : "bg-red-500/20 text-red-500 border border-red-500/20"}`}
                            >
                                {isMicOn ? <Mic size={20} /> : <MicOff size={20} />}
                            </button>
                            <button
                                onClick={() => setIsCamOn(!isCamOn)}
                                className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${isCamOn ? "bg-white/10 hover:bg-white/20 text-white" : "bg-red-500/20 text-red-500 border border-red-500/20"}`}
                            >
                                {isCamOn ? <Video size={20} /> : <VideoOff size={20} />}
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-between px-4">
                        <div className="flex items-center gap-3 text-muted-foreground group cursor-pointer" onClick={() => navigate('/meetings')}>
                            <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                            <span className="text-sm font-bold">Back to Sessions</span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground group cursor-pointer">
                            <Settings size={18} className="group-hover:rotate-45 transition-transform" />
                            <span className="text-sm font-bold">Settings</span>
                        </div>
                    </div>
                </div>

                {/* Right: Session Info & Action */}
                <div className="space-y-10">
                    <div className="space-y-4">
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center"
                        >
                            <PhoneCall className="text-primary" size={28} />
                        </motion.div>
                        <div className="space-y-1">
                            <h1 className="text-4xl lg:text-5xl font-black tracking-tighter leading-none">Ready to start?</h1>
                            <p className="text-muted-foreground text-lg font-medium leading-relaxed">
                                {session?.tutorName || "AI Tutor"} is waiting for you to join the session <span className="text-primary font-bold">"{session?.title}"</span>.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="p-6 rounded-[32px] glass-strong border border-white/10 space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center border border-green-500/20 text-green-500">
                                    <Shield size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-black uppercase tracking-widest">Secure Connection</h3>
                                    <p className="text-xs text-muted-foreground font-medium">End-to-end encrypted voice session</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20 text-blue-500">
                                    <Waves size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-black uppercase tracking-widest">Real-time Audio</h3>
                                    <p className="text-xs text-muted-foreground font-medium">Bypassing proxies for lower latency</p>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => navigate(`/call/${callId}`)}
                            className="w-full py-6 rounded-[32px] bg-primary text-primary-foreground font-black uppercase tracking-widest text-sm shadow-2xl shadow-primary/40 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3 group"
                        >
                            Join Session Now
                            <motion.div
                                animate={{ x: [0, 4, 0] }}
                                transition={{ repeat: Infinity, duration: 1.5 }}
                            >
                                <ArrowLeft className="rotate-180" size={18} />
                            </motion.div>
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
