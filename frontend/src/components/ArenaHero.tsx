import { motion, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { Play, Zap } from "lucide-react";
import React, { useEffect, useState, useRef } from "react";
import { CrowdCanvas, PeepData } from "./v1/skiper39";

export function ArenaHero() {
    const { scrollY } = useScroll();
    const y = useTransform(scrollY, [0, 500], [0, 150]);
    const opacity = useTransform(scrollY, [0, 400], [1, 0]);

    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePos({ x: e.clientX, y: e.clientY });
        };
        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, []);

    const floatingChips = [
        { label: "Lvl 5", left: "15%", bottom: "10%", delay: 0, color: "text-cyan-400", border: "border-cyan-500/50", glow: "shadow-cyan-500/30" },
        { label: "Streak 12🔥", left: "28%", bottom: "25%", delay: 1.2, color: "text-orange-400", border: "border-orange-500/50", glow: "shadow-orange-500/30" },
        { label: "MVP", left: "75%", bottom: "18%", delay: 0.5, color: "text-purple-400", border: "border-purple-500/50", glow: "shadow-purple-500/30" },
        { label: "Scholar", left: "85%", bottom: "35%", delay: 1.8, color: "text-emerald-400", border: "border-emerald-500/50", glow: "shadow-emerald-500/30" },
        { label: "Lvl 42", left: "62%", bottom: "5%", delay: 0.8, color: "text-pink-400", border: "border-pink-500/50", glow: "shadow-pink-500/30" },
        { label: "Math Master", left: "42%", bottom: "28%", delay: 2.1, color: "text-yellow-400", border: "border-yellow-500/50", glow: "shadow-yellow-500/30" },
        { label: "Top 1%", left: "10%", bottom: "40%", delay: 1.5, color: "text-blue-400", border: "border-blue-500/50", glow: "shadow-blue-500/30" },
        { label: "Quiz Pro", left: "90%", bottom: "15%", delay: 2.5, color: "text-rose-400", border: "border-rose-500/50", glow: "shadow-rose-500/30" },
    ];

    const chipsRef = useRef<(HTMLDivElement | null)[]>([]);

    const handleCrowdRender = (crowd: PeepData[]) => {
        if (!crowd || crowd.length === 0) return;

        floatingChips.forEach((chip, idx) => {
            const el = chipsRef.current[idx];
            if (el) {
                // Distribute chips evenly across a subset of the crowd
                const personIndex = Math.min((idx * 13) + 5, crowd.length - 1);
                const peep = crowd[personIndex];

                if (peep) {
                    el.style.left = `${peep.x + (peep.width * peep.scaleX) / 2}px`;
                    el.style.top = `${peep.y - 10}px`;

                    const isOffScreen = peep.x < -50 || peep.x > window.innerWidth + 50;
                    if (isOffScreen) {
                        el.style.opacity = '0';
                        el.style.pointerEvents = 'none';
                    } else {
                        el.style.opacity = '1';
                    }
                }
            }
        });
    };

    return (
        <div className="relative w-full min-h-screen bg-[#050508] overflow-hidden flex flex-col justify-center items-center font-sans mx-auto">

            {/* Subtle Animated Grid Background */}
            <div
                className="absolute inset-0 z-0 opacity-10 pointer-events-none"
                style={{
                    backgroundImage: 'linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)',
                    backgroundSize: '80px 80px',
                    transform: `perspective(1000px) rotateX(60deg) translateY(-100px) scale(3) translate(${mousePos.x * -0.01}px, ${mousePos.y * -0.01}px)`,
                    transformOrigin: 'top center',
                    transition: 'transform 0.2s ease-out'
                }}
            />

            {/* Glowing Gradient Orb Behind Headline */}
            <motion.div
                animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.15, 0.25, 0.15],
                }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-purple-500 via-cyan-500 to-blue-500 rounded-full blur-[100px] opacity-20 pointer-events-none z-0"
            />


            {/* Content Container (Center Aligned, 1100px Max) */}
            <motion.div
                style={{ y, opacity }}
                className="relative z-30 w-full max-w-[1100px] flex flex-col items-center justify-center px-6 mt-[-10vh]"
            >
                {/* Headline Tier [24px to Subtitle] */}
                <div className="flex flex-col items-center text-center leading-[1.1] mb-[24px]">
                    {["WATCH.", "COMPETE.", "CONQUER."].map((word, i) => (
                        <motion.h1
                            key={word}
                            initial={{ y: 30, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ duration: 0.8, delay: i * 0.15, ease: "easeOut" }}
                            className={`text-5xl sm:text-6xl md:text-7xl font-extrabold uppercase tracking-tight ${i === 1 ? "text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400 drop-shadow-[0_0_15px_rgba(188,19,254,0.3)]" : "text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]"
                                }`}
                        >
                            {word}
                        </motion.h1>
                    ))}
                </div>

                {/* Subtitle Tier [32px to Buttons] */}
                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 0.8, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.6 }}
                    className="text-base sm:text-lg md:text-xl text-center max-w-[650px] text-slate-200 font-medium mb-[32px] drop-shadow-md leading-relaxed z-20"
                >
                    Turn lectures into smart notes, track your study progress, and dominate real-time multiplayer quiz battles.
                </motion.p>

                {/* Action Buttons Tier [24px to Badges] */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.8 }}
                    className="flex flex-col sm:flex-row gap-[16px] mb-[24px] z-30 w-full sm:w-auto"
                >
                    {/* Primary Button */}
                    <Link
                        to="/signup"
                        className="group relative px-8 py-3.5 bg-white/10 backdrop-blur-md text-white font-bold rounded-xl overflow-hidden shadow-[0_4px_20px_rgba(0,243,255,0.15)] border border-white/20 hover:border-cyan-400/50 hover:shadow-[0_4px_25px_rgba(0,243,255,0.3)] hover:scale-[1.03] transition-all flex justify-center"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative flex items-center gap-2 text-lg">
                            Get Started <Zap size={18} className="text-cyan-300 group-hover:animate-pulse" />
                        </div>
                    </Link>

                    {/* Secondary Button */}
                    <Link
                        to="/dashboard"
                        className="group relative px-8 py-3.5 bg-black/30 backdrop-blur-md text-white font-semibold rounded-xl overflow-hidden border border-white/10 hover:border-purple-400/40 hover:bg-white/5 hover:scale-[1.03] transition-all flex justify-center"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-fuchsia-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                        <div className="relative flex items-center gap-2 text-lg text-slate-200 group-hover:text-white">
                            Watch Demo <Play size={18} className="fill-current" />
                        </div>
                    </Link>
                </motion.div>


            </motion.div>

            {/* Massive Dense Crowd Concept - 50+ Player Simulation */}
            <div className="absolute bottom-[-15vh] left-0 w-full h-[65vh] z-10 pointer-events-none flex items-end justify-center opacity-70">
                {/* Fade top of crowd to blend smoothly into background */}
                <div className="absolute inset-0 bg-gradient-to-b from-[#050508] via-transparent to-transparent z-20 pointer-events-none" />

                {/* Animated GSAP Crowd Canvas AND Floating Chips attached to people */}
                <div
                    className="absolute bottom-[0%] left-[-5%] w-[110%] h-[100%]"
                    style={{ transform: `translate(${mousePos.x * -0.02}px, 0)` }}
                >
                    <CrowdCanvas
                        src="/images/peeps/all-peeps.png"
                        rows={15}
                        cols={7}
                        className="w-full h-full opacity-100 drop-shadow-[0_-15px_30px_rgba(0,0,0,0.8)] pointer-events-none blur-[1px]"
                        onRender={handleCrowdRender}
                    />

                    {/* Interactive UI Chips connected to characters */}
                    {floatingChips.map((chip, idx) => (
                        <div
                            key={idx}
                            ref={(el) => { chipsRef.current[idx] = el; }}
                            className="absolute z-30 pointer-events-auto transition-opacity duration-300 transform -translate-x-1/2 -translate-y-[200%]"
                            style={{ left: "-9999px", top: "-9999px" }}
                        >
                            <div className="relative flex flex-col items-center">
                                {/* The Pill Badge */}
                                <div className={`relative px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-t ${chip.border} shadow-lg ${chip.glow}`}>
                                    <span className={`text-[10px] font-bold tracking-wider uppercase ${chip.color}`}>
                                        {chip.label}
                                    </span>
                                </div>
                                {/* Target drop wire */}
                                <div className={`relative w-[1px] h-4 bg-gradient-to-b from-current to-transparent ${chip.color} opacity-40`} />
                                <div className={`absolute bottom-[-4px] w-1.5 h-1.5 rounded-full bg-current ${chip.color} opacity-60 shadow-[0_0_8px_currentColor]`} />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Fade bottom of crowd to floor */}
                <div className="absolute bottom-0 inset-x-0 h-1/3 bg-gradient-to-t from-[#050508] to-transparent z-20 pointer-events-none" />
            </div>

        </div>
    );
}
