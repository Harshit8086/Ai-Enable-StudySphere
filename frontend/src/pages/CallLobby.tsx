import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    Camera,
    Mic,
    MicOff,
    Video,
    VideoOff,
    Settings,
    ChevronLeft,
    User,
    Check
} from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { motion, AnimatePresence } from "framer-motion";

export default function CallLobby() {
    const { callId } = useParams();
    const navigate = useNavigate();
    const [isMicOn, setIsMicOn] = useState(true);
    const [isCamOn, setIsCamOn] = useState(true);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);

    useEffect(() => {
        if (isCamOn) {
            startCamera();
        } else {
            stopCamera();
        }
        return () => stopCamera();
    }, [isCamOn]);

    const startCamera = async () => {
        try {
            const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            setStream(s);
            if (videoRef.current) {
                videoRef.current.srcObject = s;
            }
        } catch (err) {
            console.error("Failed to start camera", err);
            setIsCamOn(false);
        }
    };

    const stopCamera = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
    };

    return (
        <AppLayout>
            <div className="max-w-4xl mx-auto space-y-12 pb-20 pt-10">
                <button
                    onClick={() => navigate(`/meetings/${callId}`)}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors font-bold uppercase tracking-widest text-xs"
                >
                    <ChevronLeft size={16} />
                    Cancel
                </button>

                <div className="text-center space-y-4">
                    <h1 className="text-5xl font-black tracking-tight">Ready to join?</h1>
                    <p className="text-muted-foreground font-bold text-lg">Set up your call before joining</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
                    {/* Video Preview Card */}
                    <div className="relative aspect-[4/3] bg-black rounded-[40px] overflow-hidden shadow-2xl border-4 border-white/10 group">
                        <AnimatePresence mode="wait">
                            {isCamOn ? (
                                <video
                                    key="cam"
                                    ref={videoRef}
                                    autoPlay
                                    muted
                                    playsInline
                                    className="w-full h-full object-cover scale-x-[-1]"
                                />
                            ) : (
                                <motion.div
                                    key="avatar"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-secondary to-background"
                                >
                                    <div className="w-32 h-32 rounded-full bg-primary/20 flex items-center justify-center border-4 border-primary/20">
                                        <User size={64} className="text-primary" />
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Bottom Overlay Controls */}
                        <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-4 z-10">
                            <button
                                onClick={() => setIsMicOn(!isMicOn)}
                                className={`p-5 rounded-[24px] backdrop-blur-md transition-all shadow-xl hover:scale-110 active:scale-95 ${isMicOn ? "bg-white/20 text-white" : "bg-red-500 text-white shadow-red-500/20"
                                    }`}
                            >
                                {isMicOn ? <Mic size={24} /> : <MicOff size={24} />}
                            </button>
                            <button
                                onClick={() => setIsCamOn(!isCamOn)}
                                className={`p-5 rounded-[24px] backdrop-blur-md transition-all shadow-xl hover:scale-110 active:scale-95 ${isCamOn ? "bg-white/20 text-white" : "bg-red-500 text-white shadow-red-500/20"
                                    }`}
                            >
                                {isCamOn ? <Video size={24} /> : <VideoOff size={24} />}
                            </button>
                            <button className="p-5 rounded-[24px] bg-white/10 text-white backdrop-blur-md hover:bg-white/20 transition-all shadow-xl">
                                <Settings size={24} />
                            </button>
                        </div>

                        <div className="absolute top-8 left-8">
                            <div className="px-4 py-1.5 rounded-full bg-black/40 backdrop-blur-md text-[10px] font-black uppercase tracking-widest text-white border border-white/20">
                                Preview Mode
                            </div>
                        </div>
                    </div>

                    {/* Join Info */}
                    <div className="space-y-10">
                        <div className="space-y-6">
                            <h3 className="text-2xl font-black">Call Settings</h3>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-6 rounded-3xl glass-strong border border-border/50">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                            <Check size={20} />
                                        </div>
                                        <p className="font-bold">Microphone is working</p>
                                    </div>
                                    <div className="h-1 w-16 bg-secondary/30 rounded-full overflow-hidden">
                                        <motion.div
                                            animate={{ x: [-64, 64] }}
                                            transition={{ duration: 1, repeat: Infinity }}
                                            className="h-full w-10 bg-primary/50 rounded-full"
                                        />
                                    </div>
                                </div>
                                <div className="p-6 rounded-3xl glass-strong border border-border/50 flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                                        <Video size={20} />
                                    </div>
                                    <p className="font-bold">HD Video Enabled</p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-6">
                            <button
                                onClick={() => navigate(`/call/${callId}`)}
                                className="w-full py-6 rounded-[32px] bg-primary text-primary-foreground font-black uppercase tracking-widest text-lg shadow-2xl shadow-primary/30 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-3 group"
                            >
                                Join Session
                                <Video size={24} className="group-hover:translate-x-1 transition-transform" />
                            </button>
                            <p className="text-center mt-6 text-xs font-bold text-muted-foreground uppercase tracking-widest opacity-60">
                                Session ID: {callId}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
