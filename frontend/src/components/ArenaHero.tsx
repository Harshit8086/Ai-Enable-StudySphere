import { useEffect, useRef } from "react";
import { motion, useInView, useMotionValue, useTransform, animate } from "framer-motion";
import { Link } from "react-router-dom";
import { Star, CheckCircle, Users, BookOpen, Zap } from "lucide-react";
import { TextRoll } from "./ui/text-roll";

const MotionLink = motion.create(Link);

function StatCounter({ value }: { value: string }) {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: "-50px" });
    
    // Parse the numeric part and keep the suffix (%, +, K, etc.)
    const numericPart = parseInt(value.replace(/[^0-9]/g, "")) || 0;
    const suffix = value.replace(/[0-9]/g, "");
    
    const count = useMotionValue(0);
    const rounded = useTransform(count, (latest) => Math.round(latest));

    useEffect(() => {
        if (isInView) {
            animate(count, numericPart, {
                duration: 2,
                ease: "easeOut",
            });
        }
    }, [isInView, count, numericPart]);

    return (
        <span ref={ref}>
            <motion.span>{rounded}</motion.span>
            {suffix}
        </span>
    );
}

export function ArenaHero() {
    return (
        <section className="relative w-full min-h-screen bg-background flex flex-col pt-20 pb-[60px]">
            {/* Subtle top-right decorative dots */}
            <div
                className="absolute top-6 right-8 pointer-events-none"
                aria-hidden="true"
            >
                {Array.from({ length: 25 }).map((_, i) => (
                    <span
                        key={i}
                        className="inline-block w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-gray-700 m-1"
                        style={{
                            display: "inline-block",
                            margin: "3px",
                        }}
                    />
                ))}
            </div>

            {/* Faint blue glow blob (top-right) */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-400/10 dark:bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />

            <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-12 w-full py-12 lg:py-16 flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-8 min-h-[calc(100vh-5rem)]">

                {/* ─── LEFT COLUMN ─── */}
                <div className="flex flex-col items-start max-w-[520px] w-full">

                    {/* Trusted badge */}
                    <motion.div
                        initial={{ opacity: 0, y: -16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="flex items-center gap-2 px-4 py-2 rounded-full border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-sm font-medium mb-7 shadow-sm"
                    >
                        <Star size={14} className="fill-blue-500 text-blue-500" />
                        Trusted by{" "}
                        <span className="font-bold text-blue-800 dark:text-blue-200">
                            10k+
                        </span>{" "}
                        Students
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                        className="mb-5"
                    >
                        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-gray-900 dark:text-white leading-[1.3] tracking-tight">
                            <TextRoll className="inline-flex">Study Smarter</TextRoll>
                            <br />
                            <span className="flex items-center flex-wrap">
                                <TextRoll className="inline-flex">With</TextRoll>
                                <span className="inline-flex items-center gap-0 mx-1 -space-x-2 align-middle">
                                    {["👩‍💼", "👨‍💻", "🧑‍🎓"].map((emoji, i) => (
                                        <span
                                            key={i}
                                            className="inline-flex items-center justify-center w-9 h-9 rounded-full border-2 border-white dark:border-gray-950 bg-blue-100 dark:bg-blue-900 text-base shadow-sm"
                                        >
                                            {emoji}
                                        </span>
                                    ))}
                                </span>{" "}
                                <TextRoll className="inline-flex text-blue-600 dark:text-blue-400 italic">AI</TextRoll>
                            </span>
                            <TextRoll className="inline-flex">Driven Learning</TextRoll>
                        </h1>
                    </motion.div>

                    <motion.p
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="text-gray-500 dark:text-gray-400 text-base sm:text-lg leading-relaxed mb-9 max-w-[460px]"
                    >
                        Track subjects, complete topics, generate AI quizzes, and compete with
                        friends in real-time multiplayer learning
                    </motion.p>

                    {/* CTA Button */}
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="mb-12"
                    >
                        <MotionLink
                            to="/signup"
                            whileHover={{ scale: 1.05, boxShadow: "0 10px 30px -10px rgba(59, 130, 246, 0.5)" }}
                            className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-bold text-base sm:text-lg shadow-[0_8px_30px_rgba(59,130,246,0.45)] transition-all duration-300"
                        >
                            <Zap size={18} className="fill-white opacity-90" />
                            Start Learning with AI
                        </MotionLink>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="flex flex-wrap gap-x-10 gap-y-4"
                    >
                        {[
                            { value: "95%", label: "Learning Improvement" },
                            { value: "12+", label: "AI Powered Learning" },
                            { value: "25K+", label: "Active Learners" },
                        ].map((stat) => (
                            <div key={stat.label} className="flex flex-col">
                                <span className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white leading-tight">
                                    <StatCounter value={stat.value} />
                                </span>
                                <span className="text-sm text-gray-400 dark:text-gray-500 mt-0.5">
                                    {stat.label}
                                </span>
                            </div>
                        ))}
                    </motion.div>
                </div>

                {/* ─── RIGHT COLUMN — App Mockup Card ─── */}
                <motion.div
                    initial={{ opacity: 0, x: 40, scale: 0.96 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ duration: 0.7, delay: 0.3, ease: "easeOut" }}
                    className="relative w-full max-w-[480px] lg:max-w-[520px] flex-shrink-0"
                >
                    {/* Floating badge: 100+ subjects */}
                    <motion.div
                        animate={{ y: [0, -8, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute -left-6 top-1/3 z-20 flex flex-col items-center justify-center w-28 h-28 rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-500/30"
                    >
                        <span className="text-3xl font-extrabold leading-none">
                            <StatCounter value="100+" />
                        </span>
                        <span className="text-[10px] font-medium text-blue-100 mt-1 text-center leading-tight px-1">
                            Subjects Supported
                        </span>
                    </motion.div>

                    {/* Floating badge: 1500+ quizzes */}
                    <motion.div
                        animate={{ y: [0, 8, 0] }}
                        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
                        className="absolute -right-4 bottom-10 z-20 flex flex-col items-center justify-center w-32 h-20 rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-500/30 px-3"
                    >
                        <span className="text-2xl font-extrabold leading-none">
                            <StatCounter value="1500+" />
                        </span>
                        <span className="text-[10px] font-medium text-blue-100 mt-1 text-center leading-tight">
                            AI Quizzes Generated
                        </span>
                    </motion.div>

                    {/* Main mockup card */}
                    <div className="relative rounded-3xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.14)] border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
                        <motion.video
                            initial={{ scale: 1.05 }}
                            animate={{ scale: 1 }}
                            transition={{ duration: 1.2, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            src="/images/v2.mp4"
                            className="w-full h-auto object-cover flex"
                            autoPlay
                            loop
                            muted
                            playsInline
                        />
                        {/* Mask to hide watermark */}
                        <div className="absolute bottom-0 right-0 w-16 h-8 bg-gray-950/90 backdrop-blur-sm z-10" />

                        {/* Overlay feature chips on the mockup */}
                        <div className="absolute top-4 right-4 flex flex-col gap-2">
                            <motion.div 
                                animate={{ y: [0, -4, 0], shadow: ["0 0 10px rgba(59, 130, 246, 0.2)", "0 0 20px rgba(59, 130, 246, 0.4)", "0 0 10px rgba(59, 130, 246, 0.2)"] }}
                                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border border-blue-200 dark:border-blue-900/50 shadow-[0_0_15px_rgba(59,130,246,0.3)] text-xs font-semibold text-gray-700 dark:text-gray-200"
                            >
                                <CheckCircle size={12} className="text-blue-500" />
                                AI Quiz Generator
                            </motion.div>
                            <motion.div 
                                animate={{ y: [0, -4, 0] }}
                                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border border-gray-200 dark:border-gray-700 shadow text-xs font-semibold text-gray-700 dark:text-gray-200"
                            >
                                <CheckCircle size={12} className="text-blue-500" />
                                Real-Time Multiplayer Q
                            </motion.div>
                        </div>
                    </div>
                </motion.div>

            </div>
        </section>
    );
}
