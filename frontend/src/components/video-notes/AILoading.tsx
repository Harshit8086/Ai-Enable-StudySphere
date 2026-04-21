import React from 'react';
import { motion } from 'framer-motion';
import { Brain } from 'lucide-react';

interface AILoadingProps {
    status?: string;
}

const AILoading: React.FC<AILoadingProps> = ({ status = "AI is generating notes..." }) => {
    return (
        <div className="flex flex-col items-center justify-center p-12 space-y-6">
            <motion.div
                animate={{
                    scale: [1, 1.2, 1],
                    rotate: [0, 10, -10, 0],
                    filter: [
                        "drop-shadow(0 0 0px #6366f1)",
                        "drop-shadow(0 0 20px #6366f1)",
                        "drop-shadow(0 0 0px #6366f1)",
                    ],
                }}
                transition={{
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut",
                }}
                className="text-indigo-500"
            >
                <Brain size={80} />
            </motion.div>

            <div className="text-center space-y-2">
                <motion.h3
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="text-xl font-semibold text-slate-800 dark:text-slate-200"
                >
                    {status}
                </motion.h3>
                <p className="text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                    Whisper is transcribing and Llama is structuring your notes. This may take a minute.
                </p>
            </div>

            <div className="w-64 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <motion.div
                    animate={{
                        x: ["-100%", "100%"],
                    }}
                    transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        ease: "linear",
                    }}
                    className="w-1/2 h-full bg-indigo-500 rounded-full"
                />
            </div>
        </div>
    );
};

export default AILoading;
