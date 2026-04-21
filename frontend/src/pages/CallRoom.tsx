import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Camera,
    CameraOff,
    Mic,
    MicOff,
    PhoneOff,
    ScreenShare,
    MessageSquare,
    Hand,
    Settings,
    MoreHorizontal,
    Brain,
    Sparkles,
    LayoutGrid,
    Check
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/lib/api/client";

interface SessionInfo {
    callId: string;
    title: string;
    tutorName?: string;
    aiInstructions?: string;
    videoTitle?: string;
    notes?: string;
    quizJson?: string;
}

import { useWebSocketVoiceChat } from "@/hooks/useWebSocketVoiceChat";

export default function CallRoom() {
    const { callId } = useParams();
    const navigate = useNavigate();
    const [isMicOn, setIsMicOn] = useState(true);
    const [isCamOn, setIsCamOn] = useState(true);
    const [showEndModal, setShowEndModal] = useState(false);
    const [session, setSession] = useState<SessionInfo | null>(null);

    // Live AI subtitle — only shown when AI is actually speaking
    const [aiSubtitle, setAiSubtitle] = useState<string | null>(null);
    const [aiSpeaking, setAiSpeaking] = useState(false);

    const studentVideoRef = useRef<HTMLVideoElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);

    // Integration with AI Voice Chat (WebSocket real-time streaming)
    const { isThinking, isSpeaking: wsAiSpeaking, connectionState, error: aiError } = useWebSocketVoiceChat({
        sessionId: callId || "",
        tutorInstructions: session?.aiInstructions,
        videoTitle: session?.videoTitle,
        notes: session?.notes,
        quizJson: session?.quizJson,
        onAiSpeaking: setAiSpeaking,
        onAiSubtitle: setAiSubtitle,
        isActive: !showEndModal,
    });

    useEffect(() => {
        startStudentCam();
        fetchSession();
        return () => stopStudentCam();
    }, [callId]);

    const fetchSession = async () => {
        try {
            // Fetch single session detail for full metadata
            const res = await api.get<SessionInfo>(`/meetings/${callId}`);
            if (res.data) {
                setSession(res.data);
                // Set status to ACTIVE when joining
                await api.patch(`/meetings/${callId}/status`, { status: 'ACTIVE' });
            }
        } catch (err) {
            console.error("Failed to fetch session info", err);
        }
    };

    const startStudentCam = async () => {
        try {
            const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            setStream(s);
            if (studentVideoRef.current) {
                studentVideoRef.current.srcObject = s;
            }
        } catch (err) {
            console.error("Failed to start camera", err);
        }
    };

    const stopStudentCam = useCallback(() => {
        if (stream) {
            stream.getTracks().forEach(track => {
                track.stop();
                track.enabled = false;
            });
            setStream(null);
        }
        if (studentVideoRef.current) {
            studentVideoRef.current.srcObject = null;
        }
    }, [stream]);

    const handleEndCall = async () => {
        // 1. Update status first to ensure it's sent
        try {
            await api.patch(`/meetings/${callId}/status`, { status: 'PROCESSING' });
        } catch (err) {
            console.error("Failed to update status to PROCESSING", err);
        }

        // 2. Stop local media
        stopStudentCam();

        // 3. Show end modal (which deactivates voice chat)
        setShowEndModal(true);
    };

    const sessionTitle = session?.title || "AI Tutoring Session";
    const tutorName = session?.tutorName || "AI Tutor";

    return (
        <div className="fixed inset-0 bg-neutral-950 text-white flex flex-col overflow-hidden font-sans">
            {/* Top Bar */}
            <header className="px-8 py-5 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent z-20">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/20">
                        <Brain className="text-primary" size={24} />
                    </div>
                    <div>
                        <h1 className="text-lg font-black tracking-tight flex items-center gap-2">
                            {sessionTitle}
                            <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-500 text-[10px] uppercase font-black border border-red-500/20 animate-pulse">Live</span>
                        </h1>
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground opacity-60">AI Tutoring Experience</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {/* WebSocket Connection Status */}
                    <div className={`px-4 py-2 rounded-2xl glass-strong border border-white/10 flex items-center gap-3 transition-all ${
                        connectionState === 'connected' ? '' :
                        connectionState === 'reconnecting' ? 'border-yellow-500/30' :
                        connectionState === 'connecting' ? 'border-blue-500/30' :
                        'border-red-500/30'
                    }`}>
                        <div className={`w-2 h-2 rounded-full shadow-lg transition-all ${
                            connectionState === 'connected' ? 'bg-green-500 shadow-green-500/50' :
                            connectionState === 'reconnecting' ? 'bg-yellow-500 shadow-yellow-500/50 animate-pulse' :
                            connectionState === 'connecting' ? 'bg-blue-500 shadow-blue-500/50 animate-pulse' :
                            'bg-red-500 shadow-red-500/50'
                        }`} />
                        <span className="text-xs font-black uppercase tracking-widest">
                            {connectionState === 'connected' ? 'Connected' :
                             connectionState === 'reconnecting' ? 'Reconnecting...' :
                             connectionState === 'connecting' ? 'Connecting...' :
                             'Disconnected'}
                        </span>
                    </div>
                    <button className="p-3 rounded-2xl glass-strong border border-white/10 hover:bg-white/10 transition-colors">
                        <LayoutGrid size={20} />
                    </button>
                </div>
            </header>

            {/* Main Call Area */}
            <main className="flex-1 relative flex items-center justify-center p-8 bg-[#050505]">
                {/* Large AI Tutor Area */}
                <div className="relative w-full max-w-5xl aspect-video rounded-[60px] overflow-hidden bg-neutral-900 border border-white/5 shadow-2xl flex items-center justify-center group">
                    <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-purple-500/5 opacity-50" />

                    {/* AI Avatar */}
                    <div className="relative z-10 space-y-8 text-center">
                        <motion.div
                            animate={{ scale: [1, 1.05, 1], rotate: [0, 1, 0] }}
                            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                            className="w-56 h-56 rounded-full bg-gradient-to-tr from-primary to-purple-400 p-1 mx-auto shadow-2xl shadow-primary/40 ring-4 ring-white/10"
                        >
                            <div className="w-full h-full rounded-full bg-neutral-950 flex items-center justify-center">
                                <Sparkles size={80} className="text-primary" />
                            </div>
                        </motion.div>
                        <div className="space-y-1">
                            <h2 className="text-4xl font-black tracking-tighter">{tutorName}</h2>
                            <p className="text-sm font-black uppercase tracking-widest text-primary/80">
                                {aiSpeaking ? "Speaking..." : "Listening to your question..."}
                            </p>
                        </div>

                        {/* Voice Wave Animation — only when AI is speaking */}
                        <AnimatePresence>
                            {aiSpeaking && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.8 }}
                                    className="flex gap-1.5 justify-center h-12 items-center"
                                >
                                    {[...Array(8)].map((_, i) => (
                                        <motion.div
                                            key={i}
                                            animate={{ height: [12, 48, 12] }}
                                            transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.1 }}
                                            className="w-1.5 bg-primary/60 rounded-full"
                                        />
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* AI subtitle — only shown when AI has spoken something */}
                    <AnimatePresence>
                        {aiSubtitle && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 20 }}
                                className="absolute bottom-12 left-0 right-0 px-20 z-20"
                            >
                                <div className="p-6 rounded-3xl glass-strong border border-white/10 text-center max-w-2xl mx-auto backdrop-blur-3xl shadow-2xl">
                                    <p className="text-xl font-medium leading-relaxed italic text-white/90">
                                        "{aiSubtitle}"
                                    </p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Small Student Preview */}
                <div className="absolute bottom-12 right-12 w-80 aspect-video rounded-[36px] overflow-hidden border-4 border-white/10 shadow-2xl z-30 group">
                    {isCamOn ? (
                        <video
                            ref={studentVideoRef}
                            autoPlay
                            muted
                            playsInline
                            className="w-full h-full object-cover scale-x-[-1]"
                        />
                    ) : (
                        <div className="w-full h-full bg-neutral-800 flex items-center justify-center">
                            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
                                <span className="text-xl font-black">You</span>
                            </div>
                        </div>
                    )}
                    <div className="absolute bottom-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/10">
                        <div className="w-2 h-2 rounded-full bg-green-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest">You</span>
                    </div>
                </div>

                {/* Muted Warning */}
                {!isMicOn && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute bottom-28 left-1/2 -translate-x-1/2 flex items-center gap-3 px-6 py-3 rounded-full bg-red-500 text-white font-black uppercase tracking-widest text-[10px] shadow-2xl shadow-red-500/50 z-30"
                    >
                        <MicOff size={14} />
                        You are muted. Unmute to speak.
                    </motion.div>
                )}
            </main>

            {/* Control Bar */}
            <footer className="px-10 py-10 flex items-center justify-center bg-gradient-to-t from-black to-transparent z-20">
                <div className="flex items-center gap-4 glass-strong p-4 rounded-[40px] border border-white/10 shadow-2xl">
                    <ControlButton active={isMicOn} onClick={() => setIsMicOn(!isMicOn)}>
                        {isMicOn ? <Mic size={24} /> : <MicOff size={24} />}
                    </ControlButton>
                    <ControlButton active={isCamOn} onClick={() => setIsCamOn(!isCamOn)}>
                        {isCamOn ? <Camera size={24} /> : <CameraOff size={24} />}
                    </ControlButton>
                    <div className="w-[1px] h-8 bg-white/10 mx-2" />
                    <ControlButton><ScreenShare size={24} /></ControlButton>
                    <ControlButton><MessageSquare size={24} /></ControlButton>
                    <ControlButton><Hand size={24} /></ControlButton>
                    <ControlButton><Settings size={24} /></ControlButton>
                    <ControlButton><MoreHorizontal size={24} /></ControlButton>
                    <div className="w-[1px] h-8 bg-white/10 mx-2" />
                    <button
                        onClick={handleEndCall}
                        className="w-16 h-16 rounded-[28px] bg-red-500 flex items-center justify-center shadow-xl shadow-red-500/20 hover:scale-110 active:scale-95 transition-all text-white"
                    >
                        <PhoneOff size={28} />
                    </button>
                </div>
            </footer>

            {/* End Session Modal */}
            <AnimatePresence>
                {showEndModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-neutral-950/80 backdrop-blur-xl"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="relative z-10 w-full max-w-md p-10 glass-strong border border-white/10 rounded-[48px] text-center space-y-8"
                        >
                            <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto">
                                <Check className="text-green-500" size={40} />
                            </div>
                            <div className="space-y-4">
                                <h2 className="text-3xl font-black tracking-tight leading-tight">You have ended the session</h2>
                                <p className="text-muted-foreground font-medium text-lg px-4 leading-relaxed">
                                    Your AI tutor session summary will appear in a few minutes.
                                </p>
                            </div>
                            <button
                                onClick={() => navigate('/meetings')}
                                className="w-full py-5 rounded-3xl bg-primary text-primary-foreground font-black uppercase tracking-widest text-sm shadow-2xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
                            >
                                Back to Sessions
                            </button>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

function ControlButton({ children, active = true, onClick }: { children: React.ReactNode, active?: boolean, onClick?: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`w-14 h-14 rounded-[22px] flex items-center justify-center transition-all ${active
                ? "hover:bg-white/10 text-white/80 hover:text-white"
                : "bg-red-500/20 text-red-500 border border-red-500/20"
                }`}
        >
            {children}
        </button>
    );
}
