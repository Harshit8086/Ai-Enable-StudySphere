import React from 'react';
import { motion } from 'framer-motion';
import { Mic, Zap, Brain, MessageSquare } from 'lucide-react';

interface AIAvatarProps {
    state: 'idle' | 'listening' | 'thinking' | 'speaking';
}

const AIAvatar: React.FC<AIAvatarProps> = ({ state }) => {
    const isListening = state === 'listening';
    const isThinking = state === 'thinking';
    const isSpeaking = state === 'speaking';

    return (
        <div className="relative flex flex-col items-center justify-center w-full h-full bg-slate-900/50 rounded-2xl border border-white/10 overflow-hidden">
            {/* Background Glow */}
            <AnimatePresence>
                {(isListening || isThinking || isSpeaking) && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 0.2 }}
                        exit={{ opacity: 0 }}
                        className={`absolute inset-0 blur-3xl ${isListening ? 'bg-cyan-500' : isThinking ? 'bg-purple-500' : 'bg-green-500'
                            }`}
                    />
                )}
            </AnimatePresence>

            {/* Main Avatar Circle */}
            <motion.div
                animate={{
                    scale: isListening ? [1, 1.05, 1] : 1,
                    boxShadow: isSpeaking
                        ? "0 0 40px rgba(34, 197, 94, 0.4)"
                        : isListening
                            ? "0 0 40px rgba(6, 182, 212, 0.4)"
                            : "0 0 20px rgba(255, 255, 255, 0.05)"
                }}
                transition={{
                    repeat: Infinity,
                    duration: 2,
                    ease: "easeInOut"
                }}
                className={`relative z-10 w-40 h-40 rounded-full flex items-center justify-center border-4 ${isSpeaking ? 'border-green-500/50' : isListening ? 'border-cyan-500/50' : 'border-white/10'
                    } bg-slate-800 shadow-2xl`}
            >
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-slate-800 to-slate-700" />

                {/* Face Elements */}
                <div className="relative z-20 flex flex-col items-center gap-2">
                    {/* Eyes */}
                    <div className="flex gap-8">
                        <motion.div
                            animate={{
                                height: isListening ? [8, 12, 8] : 8,
                                scaleY: isThinking ? [1, 0, 1] : 1
                            }}
                            transition={{ repeat: Infinity, duration: 3 }}
                            className="w-3 bg-white rounded-full"
                        />
                        <motion.div
                            animate={{
                                height: isListening ? [8, 12, 8] : 8,
                                scaleY: isThinking ? [1, 0, 1] : 1
                            }}
                            transition={{ repeat: Infinity, duration: 3 }}
                            className="w-3 bg-white rounded-full"
                        />
                    </div>

                    {/* Mouth */}
                    <motion.div
                        animate={{
                            width: isSpeaking ? [20, 30, 20] : 24,
                            height: isSpeaking ? [4, 16, 4] : 4,
                            borderRadius: isSpeaking ? "50%" : "2px",
                            y: isSpeaking ? 4 : 8
                        }}
                        transition={{ repeat: Infinity, duration: 0.2 }}
                        className="bg-white/80"
                    />
                </div>

                {/* Pulsing Rings when listening */}
                {isListening && (
                    <motion.div
                        initial={{ scale: 0.8, opacity: 0.5 }}
                        animate={{ scale: 1.5, opacity: 0 }}
                        transition={{ repeat: Infinity, duration: 1.5 }}
                        className="absolute inset-0 rounded-full border-2 border-cyan-500"
                    />
                )}
            </motion.div>

            {/* Status Label */}
            <div className="mt-8 z-10 flex flex-col items-center gap-2">
                <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
                    {isListening && <Mic className="w-4 h-4 text-cyan-400 animate-pulse" />}
                    {isThinking && <Brain className="w-4 h-4 text-purple-400 animate-bounce" />}
                    {isSpeaking && <MessageSquare className="w-4 h-4 text-green-400" />}
                    {!isListening && !isThinking && !isSpeaking && <Zap className="w-4 h-4 text-slate-400" />}

                    <span className="text-sm font-medium text-slate-200 capitalize tracking-wide">
                        {state === 'idle' ? 'AI Teacher Ready' : state === 'listening' ? 'Listening...' : state === 'thinking' ? 'Thinking...' : 'Explaining...'}
                    </span>
                </div>
            </div>
        </div>
    );
};

import { AnimatePresence } from 'framer-motion';
export default AIAvatar;
