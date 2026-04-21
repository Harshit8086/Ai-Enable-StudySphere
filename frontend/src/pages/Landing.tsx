import { useRef, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useInView, AnimatePresence, useMotionValue, animate } from "framer-motion";
import {
  ArrowRight, Sparkles, Brain, BarChart3, Box, Trophy,
  Flame, Zap, Target, Clock, BookOpen, Lightbulb, ChevronRight,
  Play, Star, Award, TrendingUp, Users, CheckCircle, Sun, Moon,
  Gamepad2, Cpu, Timer, Crown, Radio, Menu, X,
  FileVideo, Youtube, Video, FileText, ChevronDown
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import HeroScene from "../components/HeroScene";
import { VideoToNotesModal } from "@/components/VideoToNotesModal";
import { Skiper39 } from "@/components/v1/skiper39";
import { Carousel_003 } from "@/components/v1/skiper49";
import { Bot } from "lucide-react";

const MotionLink = motion(Link);



const features = [
  {
    icon: Video,
    title: "AI Video Tutoring",
    desc: "Experience the future of learning with real-time AI-led video sessions. Get live explanations and instant answers to your study questions.",
    longDesc: "Our AI Video Tutoring system uses cutting-edge computer vision and NLP to provide a truly interactive learning experience. It's like having a world-class tutor available 24/7, capable of understanding your facial expressions and tone to adapt its teaching style.",
    benefits: ["Personalized 1-on-1 attention", "Context-aware explanations", "Adaptive teaching pace", "Emotional intelligence integration"],
    gradient: "from-blue-600 to-indigo-600"
  },
  {
    icon: FileVideo,
    title: "Video to Smart Notes",
    desc: "Convert any YouTube video or lecture into structured study notes and dynamic quizzes instantly. Never transcribe manually again.",
    longDesc: "Stop wasting hours taking notes. Our AI analyzes video content, identifies key concepts, and generates structured, hierarchical notes with timestamps. It even creates context-relevant quizzes to test your understanding immediately after watching.",
    benefits: ["Instant transcript analysis", "Automatic key-point extraction", "Hierarchical note structure", "Auto-generated quiz integration"],
    gradient: "from-rose-500 to-pink-500"
  },
  {
    icon: Gamepad2,
    title: "Multiplayer Quiz Arena",
    desc: "Challenge up to 50 players in real-time! Compete in thrilling quiz battles with live leaderboards and AI-generated questions.",
    longDesc: "Turn studying into a social sport. Join or host rooms with up to 50 participants. Questions are generated in real-time based on your study materials, ensuring no two games are ever the same.",
    benefits: ["50-player simultaneous matches", "Real-time competitive edge", "Dynamic difficulty scaling", "Social study communities"],
    gradient: "from-violet-500 to-purple-500"
  },
  {
    icon: Box,
    title: "3D Quiz Review",
    desc: "Relive your quiz attempts in a stunning 3D environment. Identify knowledge gaps with interactive visual analytics and spatial diagrams.",
    longDesc: "Don't just look at a score—immerse yourself in your data. Our 3D review mode maps your performance onto a spatial grid, allowing you to fly through your successes and target your weaknesses with precision.",
    benefits: ["Spatial data visualization", "Interactive concept mapping", "Immersive error analysis", "Progressive path discovery"],
    gradient: "from-cyan-500 to-blue-500"
  },
  {
    icon: Brain,
    title: "Smart AI Study Planner",
    desc: "Get personalized study plans powered by advanced AI that adapts to your learning style, goals, and daily schedule.",
    longDesc: "Your time is valuable. Our planner analyzes your syllabi, exam dates, and current knowledge levels to build a dynamic schedule that prioritizes what matters most for your academic success.",
    benefits: ["Dynamically adjusting schedule", "Stress-reduction prioritizer", "Syllabus-to-action mapping", "Goal-oriented milestone tracking"],
    gradient: "from-emerald-500 to-teal-500"
  },
  {
    icon: BarChart3,
    title: "Real-Time Progress Analytics",
    desc: "Track your academic growth with detailed heatmaps, performance trends, and AI-driven insights across all subjects.",
    longDesc: "Knowledge is power. Dive deep into your study patterns with high-fidelity heatmaps that show exactly when and how you learn best. Get predictive analytics on your upcoming exam performance.",
    benefits: ["Predictive grade modeling", "Focus-depth heatmaps", "Habit-tracking dashboards", "Cross-subject performance trends"],
    gradient: "from-purple-500 to-pink-500"
  },
  {
    icon: Sparkles,
    title: "AI Quiz Generator",
    desc: "Generate personalized quizzes with adaptive difficulty. Every test features unique questions powered by advanced AI.",
    longDesc: "Manual quiz creation is obsolete. Upload your textbooks or notes, and our AI will craft high-quality multiple-choice, open-ended, and case-study questions that challenge your specific weak points.",
    benefits: ["Unlimited custom questions", "Multiple question formats", "Weakness-targeted testing", "Instant feedback loops"],
    gradient: "from-orange-500 to-amber-500"
  },
  {
    icon: Trophy,
    title: "Gamified Learning System",
    desc: "Earn XP, unlock badges, and level up your character. Turn your study sessions into an epic adventure of academic growth.",
    longDesc: "Incentivize your brain's reward centers. Unlock cosmetic rewards, earn prestigious titles, and level up through a deep RPG-inspired progression system that makes learning genuinely addictive.",
    benefits: ["Avatar customization & gear", "Prestige ranking tiers", "Epic achievement unlocks", "Daily quest challenges"],
    gradient: "from-yellow-400 to-orange-500"
  },
  {
    icon: Flame,
    title: "Streak & Momentum Tracking",
    desc: "Maintain daily streaks and accumulate XP multipliers. Never lose your momentum with smart reminders and goal tracking.",
    longDesc: "Consistency is the key to mastery. Our streak engine calculates your momentum and provides XP multipliers for dedicated study blocks, helping you stay focused when it matters most.",
    benefits: ["Momentum-based XP boosts", "Smart nudge notifications", "Consistent habit building", "Streak freeze protection"],
    gradient: "from-red-500 to-rose-500"
  },
  {
    icon: Bot,
    title: "24/7 AI Study Assistant",
    desc: "Your personal academic companion. Ask questions, clarify concepts, and get homework help anytime, anywhere.",
    longDesc: "A personal tutor in your pocket. Whether it's 3 AM or 3 PM, our assistant can solve complex math problems, debug code, or explain the nuances of historical events with infinite patience.",
    benefits: ["Instant multi-modal responses", "Step-by-step problem solving", "Unlimited query context", "Voice & image input support"],
    gradient: "from-indigo-500 to-purple-500"
  },
];

const howItWorks = [
  { step: 1, title: "Create or Join a Space", desc: "Start an AI video session, a multiplayer quiz room, or a solo study flow.", icon: Box },
  { step: 2, title: "Interact with AI", desc: "Generate notes from videos, chat with your study assistant, or join a live AI tutoring call.", icon: Sparkles },
  { step: 3, title: "Test & Compete", desc: "Take AI-generated quizzes, review in 3D, or climb the multiplayer leaderboards.", icon: Trophy },
  { step: 4, title: "Track academic growth", desc: "Monitor your progress with deep analytics and level up your global ranking.", icon: TrendingUp },
];



function AnimatedSection({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function FeatureCard({ feature, index, onClick }: { feature: typeof features[0]; index: number; onClick: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -12, scale: 1.02, transition: { duration: 0.3 } }}
      onClick={onClick}
      className="glass-card rounded-2xl p-8 group cursor-pointer relative overflow-hidden active:scale-95 transition-transform flex flex-col h-full min-h-[400px]"
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-300`} />
      <div className={`relative w-14 h-14 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
        <feature.icon size={28} className="text-white" />
      </div>
      <h3 className="text-xl font-bold text-foreground mb-3">{feature.title}</h3>
      <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
      <div className="mt-auto pt-6 flex items-center gap-2 text-primary font-semibold text-sm group-hover:translate-x-2 transition-transform">
        Learn more <ChevronRight size={16} />
      </div>
      <div className={`absolute -bottom-2 -right-2 w-24 h-24 bg-gradient-to-br ${feature.gradient} opacity-10 rounded-full blur-2xl`} />
    </motion.div>
  );
}

function FeatureModal({ feature, onClose }: { feature: typeof features[0] | null, onClose: () => void }) {
  if (!feature) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6 bg-background/80 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="w-full max-w-2xl glass-strong rounded-[1.5rem] sm:rounded-[2.5rem] overflow-hidden shadow-2xl relative max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2 rounded-full bg-secondary/50 hover:bg-secondary text-foreground transition-colors z-20"
        >
          <X size={20} />
        </button>

        <div className="overflow-y-auto">
          <div className={`h-24 sm:h-32 bg-gradient-to-r ${feature.gradient} flex items-center px-6 sm:px-8 relative overflow-hidden shrink-0`}>
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/3 blur-3xl" />
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-lg border border-white/20 relative z-10">
              <feature.icon size={24} className="sm:size-8 text-white text-3xl" />
            </div>
          </div>

          <div className="p-6 sm:p-10 md:p-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">{feature.title}</h2>
            <p className="text-base sm:text-lg text-muted-foreground mb-6 sm:mb-8 leading-relaxed">
              {feature.longDesc}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 mb-8">
              {feature.benefits?.map((benefit, i) => (
                <div key={i} className="flex items-center gap-3 p-3 sm:p-4 rounded-xl bg-secondary/30 border border-border/50">
                  <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${feature.gradient} shrink-0`} />
                  <span className="text-xs sm:text-sm font-medium text-foreground/90">{benefit}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-4">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-6 py-3 rounded-xl border border-border hover:bg-secondary text-foreground transition-colors font-medium text-sm sm:text-base order-2 sm:order-1"
              >
                Close
              </button>
              <Link
                to="/signup"
                className={`w-full sm:w-auto px-8 py-3 rounded-xl bg-gradient-to-r ${feature.gradient} text-white font-bold shadow-lg hover:opacity-90 transition-opacity text-center text-sm sm:text-base order-1 sm:order-2`}
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Redesigned HowItWorksSection integrated below using howItWorks array directly


function GamificationPreview() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {/* ── Main Profile & Level Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="md:col-span-2 lg:col-span-2 lg:row-span-2 glass-strong rounded-[2.5rem] p-6 sm:p-10 relative overflow-hidden group border border-white/10 hover:border-cyan-500/30 transition-colors"
      >
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-[80px] group-hover:bg-cyan-500/20 transition-all duration-700" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-violet-500/5 rounded-full blur-[100px]" />

        <div className="relative z-10 h-full flex flex-col">
          <div className="flex justify-between items-start mb-12">
            <div className="space-y-4">
              <motion.span
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 }}
                className="px-4 py-1.5 rounded-full bg-cyan-500/10 text-cyan-400 text-[10px] font-black uppercase tracking-[0.2em] border border-cyan-500/20"
              >
                Rank: Pro Scholar
              </motion.span>
              <h3 className="text-4xl sm:text-5xl font-black text-foreground tracking-tighter leading-none">
                Level <span className="gradient-text">12</span>
              </h3>
              <p className="text-muted-foreground font-medium flex items-center gap-2">
                <Users size={16} className="text-cyan-400" /> Top 1% this week
              </p>
            </div>
            <motion.div
              whileHover={{ rotate: [0, -10, 10, 0], scale: 1.1 }}
              transition={{ duration: 0.5 }}
              className="w-24 h-24 rounded-[2rem] gradient-primary flex items-center justify-center shadow-2xl shadow-cyan-500/40 relative"
            >
              <Award size={48} className="text-white drop-shadow-lg" />
              <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-white text-black flex items-center justify-center text-xs font-black shadow-xl">
                12
              </div>
            </motion.div>
          </div>

          <div className="mt-auto space-y-8">
            <div className="flex items-end justify-between">
              <div className="space-y-1">
                <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest opacity-60">Experience Progress</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-4xl font-black text-foreground">2,450</p>
                  <p className="text-lg text-muted-foreground font-medium">/ 3,000 XP</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-cyan-400">82%</p>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">+550 to Lvl 13</p>
              </div>
            </div>

            <div className="relative h-6 bg-secondary/30 rounded-2xl overflow-hidden p-1.5 border border-white/5 shadow-inner">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: "82%" }}
                viewport={{ once: true }}
                transition={{ duration: 1.8, ease: "circOut", delay: 0.4 }}
                className="h-full rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 relative shadow-[0_0_20px_rgba(34,211,238,0.4)]"
              >
                {/* Animated Shine Effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full animate-[shimmer_2s_infinite]" />
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Daily Streak Milestone Card ── */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 0.2, duration: 0.6 }}
        whileHover={{ y: -8, transition: { duration: 0.3 } }}
        className="glass-card rounded-[2.5rem] p-8 flex flex-col justify-between group hover:bg-orange-500/5 transition-all duration-500 border border-white/5 hover:border-orange-500/20"
      >
        <div className="flex justify-between items-start">
          <div className="w-14 h-14 rounded-2xl bg-orange-500/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-orange-500/20 transition-all duration-500 shadow-lg shadow-orange-500/5">
            <Flame size={32} className="text-orange-500" />
          </div>
          <div className="px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-[10px] font-bold text-orange-500 uppercase tracking-wider">
            Legendary
          </div>
        </div>
        <div className="mt-8">
          <div className="flex items-baseline gap-1">
            <p className="text-5xl sm:text-6xl font-black text-foreground leading-none tracking-tighter">42</p>
          </div>
          <p className="text-sm font-bold text-muted-foreground mt-2 uppercase tracking-[0.2em] opacity-80">Day Streak 🔥</p>
          <div className="mt-6 flex gap-1.5">
            {[1, 2, 3, 4, 5].map((d) => (
              <div key={d} className={`h-1.5 flex-1 rounded-full ${d <= 4 ? "bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]" : "bg-white/10"}`} />
            ))}
          </div>
        </div>
      </motion.div>

      {/* ── XP Growth Multiplier Card ── */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 0.3, duration: 0.6 }}
        whileHover={{ y: -8, transition: { duration: 0.3 } }}
        className="glass-card rounded-[2.5rem] p-8 flex flex-col justify-between group hover:bg-yellow-500/5 transition-all duration-500 border border-white/5 hover:border-yellow-500/20"
      >
        <div className="flex justify-between items-start">
          <div className="w-14 h-14 rounded-2xl bg-yellow-500/10 flex items-center justify-center group-hover:scale-110 group-hover:bg-yellow-500/20 transition-all duration-500 shadow-lg shadow-yellow-500/5">
            <Zap size={32} className="text-yellow-500" />
          </div>
          <div className="px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-[10px] font-bold text-yellow-500 uppercase tracking-wider">
            2.5x Boost
          </div>
        </div>
        <div className="mt-8">
          <p className="text-3xl font-black text-foreground leading-none tracking-tight">12,450</p>
          <p className="text-sm font-bold text-muted-foreground mt-2 uppercase tracking-[0.2em] opacity-80">Lifetime XP</p>
          <p className="text-[10px] text-yellow-500 font-bold mt-4 flex items-center gap-1.5">
            <TrendingUp size={12} /> +15% from yesterday
          </p>
        </div>
      </motion.div>

      {/* ── Achievement Gallery Sidebar ── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.4, duration: 0.8 }}
        className="lg:col-span-2 glass-card rounded-[2.5rem] p-8 border border-white/5 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Target size={120} className="text-purple-500 rotate-12" />
        </div>

        <div className="relative z-10 flex flex-col h-full">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h4 className="text-xl font-black text-foreground tracking-tight">Badge Shelf</h4>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-[0.1em] mt-1">28 Unlocked Achievements</p>
            </div>
            <button className="text-[10px] font-black uppercase tracking-widest text-cyan-400 hover:text-cyan-300 transition-colors">View All Archive</button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {[
              { icon: BookOpen, color: "text-blue-400", bg: "bg-blue-400/10 shadow-blue-400/20" },
              { icon: Trophy, color: "text-yellow-400", bg: "bg-yellow-400/10 shadow-yellow-400/20" },
              { icon: Zap, color: "text-cyan-400", bg: "bg-cyan-400/10 shadow-cyan-400/20" },
              { icon: Star, color: "text-purple-400", bg: "bg-purple-400/10 shadow-purple-400/20" }
            ].map((badge, i) => (
              <motion.div
                key={i}
                whileHover={{
                  y: -5,
                  scale: 1.15,
                  rotate: [0, -5, 5, 0]
                }}
                className={`aspect-square rounded-2xl ${badge.bg} flex items-center justify-center ${badge.color} border border-white/5 cursor-pointer shadow-lg hover:shadow-xl transition-all duration-300`}
              >
                <badge.icon size={24} />
              </motion.div>
            ))}
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="aspect-square rounded-2xl bg-white/5 flex flex-col items-center justify-center text-muted-foreground border border-dashed border-white/10 cursor-pointer hover:bg-white/10 transition-colors"
            >
              <span className="text-sm font-black text-foreground">+24</span>
              <span className="text-[8px] font-bold uppercase tracking-tighter">More</span>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}



import { ArenaHero } from "@/components/ArenaHero";

interface HeroSectionProps {
  onOpenModal: () => void;
}

function HeroSection({ onOpenModal }: HeroSectionProps) {
  return <ArenaHero />;
}

function AIVideoTutoringSection() {
  return (
    <section className="py-[60px] px-4 sm:px-6 relative bg-background">
      {/* Decorative background blur */}
      <div className="absolute top-1/2 left-1/4 w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

          <AnimatedSection className="text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/20 text-blue-400 text-sm mb-6">
              <Video size={14} />
              Flagship Feature
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-foreground mb-6 leading-tight">
              Real-Time <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">AI Video Tutoring</span>
            </h2>
            <p className="text-lg sm:text-xl text-muted-foreground/90 max-w-xl mb-10 leading-relaxed">
              Experience the future of personalized education. Join live video calls with your AI tutor, get instant feedback, and solve complex problems together in real-time.
            </p>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <MotionLink
                to="/signup"
                whileHover={{ scale: 1.05, boxShadow: "0 0 30px -5px rgba(59, 130, 246, 0.4)" }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-500 text-white font-semibold text-lg hover:opacity-90 transition-all shadow-lg shadow-blue-500/20"
              >
                <Video size={20} />
                Try Live Session
              </MotionLink>
            </motion.div>
          </AnimatedSection>

          {/* Image Section */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-2xl"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 via-transparent to-purple-500/20 rounded-[2.5rem] blur-3xl opacity-50" />
            <img
              src="/images/ai-tutoring.png"
              alt="AI Video Tutoring Interface"
              className="relative z-10 w-full h-auto drop-shadow-2xl rounded-2xl border border-white/5 object-cover"
              loading="lazy"
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function MultiplayerQuizSection() {
  return (
    <section className="py-[60px] px-4 sm:px-6 relative bg-background">
      {/* Decorative background blur */}
      <div className="absolute top-1/2 right-1/4 w-[600px] h-[600px] bg-violet-500/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

          {/* Image Section - Left */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-2xl order-last lg:order-first mt-12 lg:mt-0"
          >
            <div className="absolute inset-0 bg-gradient-to-tr from-violet-500/20 via-transparent to-fuchsia-500/20 rounded-[2.5rem] blur-3xl opacity-50" />
            <img
              src="/images/quiz-arena.png"
              alt="Multiplayer Quiz Arena"
              className="relative z-10 w-full h-auto drop-shadow-2xl rounded-2xl border border-white/5 object-cover"
              loading="lazy"
            />
          </motion.div>

          <AnimatedSection className="text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-500/20 text-violet-400 text-sm mb-6">
              <Gamepad2 size={14} />
              Competitive Learning
            </div>
            <h2 className="text-4xl sm:text-5xl lg:text-5xl font-extrabold text-foreground mb-6 leading-tight">
              Multiplayer <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 via-fuchsia-400 to-purple-400">Quiz Arena</span>
            </h2>
            <p className="text-lg sm:text-xl text-muted-foreground/90 max-w-xl mb-10 leading-relaxed">
              Challenge up to 50 players in real-time! AI generates unique questions for every game, ensuring a fresh and competitive experience every time you play.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
              <div className="flex items-start gap-3">
                <div className="mt-1 w-5 h-5 rounded-full bg-violet-500/20 flex items-center justify-center shrink-0">
                  <Users size={12} className="text-violet-400" />
                </div>
                <div>
                  <h4 className="font-bold text-foreground text-sm">50-Player Chaos</h4>
                  <p className="text-xs text-muted-foreground">Massive real-time battles.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="mt-1 w-5 h-5 rounded-full bg-cyan-500/20 flex items-center justify-center shrink-0">
                  <Cpu size={12} className="text-cyan-400" />
                </div>
                <div>
                  <h4 className="font-bold text-foreground text-sm">AI Dynamic Engine</h4>
                  <p className="text-xs text-muted-foreground">Unique questions every time.</p>
                </div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <MotionLink
                to="/signup"
                whileHover={{ scale: 1.05, boxShadow: "0 0 30px -5px rgba(139, 92, 246, 0.4)" }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-purple-600 text-white font-semibold text-lg hover:opacity-90 transition-all shadow-lg shadow-violet-500/20"
              >
                <Play size={20} />
                Enter Arena
              </MotionLink>
            </motion.div>
          </AnimatedSection>
        </div>
      </div>
    </section>
  );
}

interface VideoNotesSectionProps {
  onOpenModal: () => void;
}

function VideoNotesSection({ onOpenModal }: VideoNotesSectionProps) {
  return (
    <section id="video-to-notes" className="py-[60px] px-4 sm:px-6 relative bg-background">
      {/* Glowing orbs */}
      <div className="absolute top-1/4 left-0 w-[500px] h-[500px] bg-violet-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-0 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-8 items-center">

          {/* Image Section */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            className="relative lg:mr-auto w-full max-w-2xl order-last lg:order-first mt-12 lg:mt-0"
          >
            {/* Soft backdrop for image */}
            <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/20 via-transparent to-violet-500/20 rounded-[2.5rem] blur-3xl opacity-50" />
            <img
              src="/images/video-to-notes.png"
              alt="Video to Smart Notes Interface"
              className="relative z-10 w-full h-auto drop-shadow-2xl rounded-2xl border border-white/5 object-cover"
              loading="lazy"
            />
          </motion.div>

          <AnimatedSection className="text-left lg:ml-auto">
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-foreground mb-6 leading-tight">
              From Video to <br className="hidden sm:block" />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400">Smart Notes</span>
            </h2>
            <p className="text-lg sm:text-xl text-muted-foreground/90 max-w-xl mb-10 leading-relaxed">
              Transform any video into structured study materials instantly. No more manual note-taking.
            </p>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: "0 0 30px -5px rgba(139, 92, 246, 0.4)" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onOpenModal()}
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 text-white font-semibold text-lg hover:opacity-90 transition-all shadow-lg shadow-violet-500/20"
              >
                <Play size={20} className="fill-white" />
                See How It Works
              </motion.button>
              <MotionLink
                to="/signup"
                whileHover={{ scale: 1.05, backgroundColor: "rgba(255, 255, 255, 0.08)" }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-white/5 border border-white/10 text-foreground font-semibold text-lg transition-all hover:border-white/20"
              >
                <Youtube size={20} />
                Try Now
              </MotionLink>
            </motion.div>
          </AnimatedSection>

        </div>
      </div>
    </section>
  );
}

const faqs = [
  { q: "How does AI Video Tutoring work?", a: "You can start a live video session with our AI tutor who has full context of your study materials. It's like having a personal tutor available 24/7 to explain complex topics, answer questions, and guide you through your learning journey." },
  { q: "What is the AI Study Planner?", a: "Our AI Study Planner analyzes your syllabi, exam dates, and current knowledge levels to build a dynamic schedule. It prioritizes what matters most, helping you prepare effectively for your exams while reducing stress." },
  { q: "Is the Video to Notes feature free?", a: "Yes! You can process basic videos for free with an introductory allowance, letting you test out our AI capabilities before upgrading." },
  { q: "How many players can join a multiplayer quiz?", a: "Up to 50 players can join a single real-time quiz room to compete with live leaderboards, countdowns, and unique AI-generated questions." },
  { q: "Can I download my AI generated notes?", a: "Absolutely. With a single click, you can export your structured notes, including summaries and AI findings, to a beautiful, professionally formatted PDF." },
];

function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="py-[60px] px-4 sm:px-6 bg-gradient-to-b from-transparent via-cyan-500/5 to-transparent">
      <div className="max-w-4xl mx-auto">
        <AnimatedSection className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-6">
            Frequently Asked <span className="gradient-text">Questions</span>
          </h2>
          <p className="text-lg text-muted-foreground">Everything you need to know about <span className="brand-font">StudySphere</span></p>
        </AnimatedSection>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: i * 0.1 }}
              className="border border-white/10 rounded-2xl glass-card overflow-hidden group hover:border-cyan-500/20 transition-colors"
            >
              <button
                className="w-full flex items-center justify-between p-6 text-left"
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
              >
                <span className="font-semibold text-lg">{faq.q}</span>
                <ChevronDown className={`transform transition-transform ${openIndex === i ? "rotate-180" : ""}`} />
              </button>
              <AnimatePresence>
                {openIndex === i && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="px-6 pb-6 text-muted-foreground"
                  >
                    {faq.a}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FeaturesSection() {
  const [selectedFeature, setSelectedFeature] = useState<typeof features[0] | null>(null);

  return (
    <section className="py-[60px] px-4 sm:px-6 relative">
      <div className="max-w-7xl mx-auto">
        <AnimatedSection className="text-center mb-20">
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Powerful <span className="gradient-text">Features</span>
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto px-4">
            Everything you need to transform your study habits and achieve academic success
          </p>
        </AnimatedSection>

        <div className="w-full">
          <Carousel_003
            autoplay={true}
            loop={true}
            showPagination={true}
            className="w-full"
            children={features.map((feature, index) => (
              <FeatureCard
                key={feature.title}
                feature={feature}
                index={index}
                onClick={() => setSelectedFeature(feature)}
              />
            ))}
          />
        </div>
      </div>

      <AnimatePresence>
        {selectedFeature && (
          <FeatureModal
            feature={selectedFeature}
            onClose={() => setSelectedFeature(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section className="py-[60px] px-4 sm:px-6 bg-background relative overflow-hidden">
      {/* Decorative background effects */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute left-0 bottom-1/4 w-96 h-96 bg-violet-500/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        <AnimatedSection className="text-center mb-32">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-bold uppercase tracking-widest mb-6 border border-cyan-500/20">
            The Process
          </div>
          <h2 className="text-3xl sm:text-5xl lg:text-7xl font-black text-foreground mb-8 tracking-tighter">
            Your Journey to <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-indigo-400">Mastery</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto px-4 leading-relaxed font-medium">
            Everything you need to transform your academic life, powered by state-of-the-art AI.
          </p>
        </AnimatedSection>

        <div className="relative space-y-20 lg:space-y-0">
          {/* Central spine for desktop */}
          <div className="hidden lg:block absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-cyan-500/20 via-violet-500/20 to-transparent -translate-x-1/2" />

          {howItWorks.map((step, index) => (
            <div key={step.step} className="relative">
              <div className={`flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-0 ${index % 2 !== 0 ? 'lg:flex-row-reverse' : ''}`}>

                {/* ── Content Card ── */}
                <motion.div
                  initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-100px" }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full lg:w-[42%] group"
                >
                  <div className="glass-card rounded-[2rem] p-6 lg:p-10 border border-white/5 hover:border-cyan-500/20 transition-all duration-500 relative overflow-hidden">
                    {/* Background glow for card */}
                    <div className="absolute -top-20 -right-20 w-40 h-40 bg-cyan-500/5 rounded-full blur-3xl group-hover:bg-cyan-500/10 transition-colors" />

                    <div className="relative z-10">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center text-white shadow-lg shadow-cyan-500/20 group-hover:rotate-12 transition-transform duration-500">
                          <step.icon size={28} />
                        </div>
                        <h3 className="text-2xl font-bold text-foreground group-hover:text-cyan-400 transition-colors tracking-tight">
                          {step.title}
                        </h3>
                      </div>
                      <p className="text-muted-foreground text-lg leading-relaxed font-medium">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                </motion.div>

                {/* ── Center Indicator ── */}
                <div className="flex-shrink-0 relative z-20">
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2, type: "spring", damping: 15 }}
                    className="w-20 h-20 rounded-full border-4 border-background bg-secondary/80 backdrop-blur-xl flex items-center justify-center relative shadow-2xl group"
                  >
                    {/* Inner glowing ring */}
                    <div className="absolute inset-2 rounded-full border border-white/10 group-hover:border-cyan-500/50 transition-colors" />

                    <span className="text-3xl font-black gradient-text">
                      {step.step}
                    </span>

                    {/* Horizontal Connector Line for Desktop */}
                    <div className={`hidden lg:block absolute top-1/2 -translate-y-1/2 w-16 h-px bg-gradient-to-r ${index % 2 === 0 ? 'from-cyan-500/50 to-transparent left-20' : 'from-transparent to-cyan-500/50 right-20'}`} />
                  </motion.div>
                </div>

                {/* ── Empty Side Spacing ── */}
                <div className="hidden lg:block w-[42%]" aria-hidden="true" />
              </div>

              {/* Space between segments */}
              {index < howItWorks.length - 1 && (
                <div className="lg:h-32" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function GamificationSection() {
  return (
    <section className="py-[60px] px-4 sm:px-6 relative">
      <div className="absolute top-1/2 right-10 -translate-y-1/2 w-[600px] h-[600px] bg-purple-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="max-w-7xl mx-auto relative z-10">
        <AnimatedSection className="text-center mb-20 max-w-3xl mx-auto">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Level Up Your <span className="gradient-text">Learning</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Turn studying into an exciting game with XP, streaks, and achievements
          </p>
        </AnimatedSection>

        <GamificationPreview />
      </div>
    </section>
  );
}



function FinalCTASection() {
  return (
    <section className="py-[60px] px-4 sm:px-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/10 to-transparent" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-500/20 rounded-full blur-[120px]" />

      <div className="max-w-4xl mx-auto text-center relative z-10">
        <AnimatedSection>
          <h2 className="text-3xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Ready to Upgrade Your <span className="gradient-text">Study System?</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10">
            Join thousands of students already using StudySphere to achieve their academic goals
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
            <MotionLink
              to="/signup"
              whileHover={{ scale: 1.05, boxShadow: "0 20px 40px -20px rgba(0, 212, 255, 0.5)" }}
              whileTap={{ scale: 0.98 }}
              className="flex items-center gap-2 px-10 py-5 rounded-xl gradient-primary text-primary-foreground font-semibold text-lg transition-all glow-cyan"
            >
              Start Conquering Your Studies <ArrowRight size={20} />
            </MotionLink>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-8 mt-12 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <CheckCircle size={16} className="text-green-400" />
              Free to start
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle size={16} className="text-green-400" />
              No credit card required
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle size={16} className="text-green-400" />
              Cancel anytime
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}



function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <motion.button
      whileHover={{ scale: 1.1, rotate: 12 }}
      whileTap={{ scale: 0.9 }}
      onClick={toggleTheme}
      className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
      aria-label="Toggle theme"
    >
      {isDark ? (
        <Sun size={18} className="text-yellow-400" />
      ) : (
        <Moon size={18} className="text-slate-600" />
      )}
    </motion.button>
  );
}

function FooterSection() {
  return (
    <footer className="py-[60px] px-4 sm:px-6 bg-gradient-to-t from-primary/5 to-transparent overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <AnimatedSection>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
            <div className="col-span-1 lg:col-span-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-3 mb-6">
                <img src="/logo.png" alt="StudySphere" className="w-10 h-10" />
                <span className="font-bold text-xl gradient-text">StudySphere</span>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed mb-6 max-w-sm mx-auto sm:mx-0">
                Empowering students with AI-driven insights, gamified learning, and real-time multiplayer challenges.
                Join the future of education.
              </p>
              <div className="flex items-center justify-center sm:justify-start gap-4">
                <motion.a
                  whileHover={{ scale: 1.1, y: -4 }}
                  href="https://github.com/Harshit8086" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-xl bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
                </motion.a>
                <motion.a
                  whileHover={{ scale: 1.1, y: -4 }}
                  href="https://www.linkedin.com/in/harshit-kumar-b16a57282/" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-xl bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                </motion.a>
              </div>
            </div>

            <div className="text-center sm:text-left">
              <h4 className="font-bold text-foreground mb-6">Product</h4>
              <ul className="space-y-4 text-sm">
                <li><Link to="/signup" className="text-muted-foreground hover:text-cyan-400 transition-colors">Video to Notes</Link></li>
                <li><Link to="/signup" className="text-muted-foreground hover:text-cyan-400 transition-colors">Live AI Tutoring</Link></li>
                <li><Link to="/signup" className="text-muted-foreground hover:text-cyan-400 transition-colors">Multiplayer Arena</Link></li>
                <li><Link to="/signup" className="text-muted-foreground hover:text-cyan-400 transition-colors">AI Quiz Engine</Link></li>
              </ul>
            </div>

            <div className="text-center sm:text-left">
              <h4 className="font-bold text-foreground mb-6">Company</h4>
              <ul className="space-y-4 text-sm">
                <li><Link to="/about" className="text-muted-foreground hover:text-primary transition-colors">About Us</Link></li>
                <li><Link to="/privacy" className="text-muted-foreground hover:text-primary transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms" className="text-muted-foreground hover:text-primary transition-colors">Terms of Service</Link></li>
                <li><Link to="/contact" className="text-muted-foreground hover:text-primary transition-colors">Contact</Link></li>
              </ul>
            </div>

            <div className="text-center sm:text-left">
              <h4 className="font-bold text-foreground mb-6">Newsletter</h4>
              <p className="text-muted-foreground text-sm mb-4">Stay updated with our latest features.</p>
              <div className="flex flex-col gap-3 max-w-sm mx-auto sm:mx-0">
                <input
                  type="email"
                  placeholder="Enter your email"
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500/50 transition-all placeholder:text-muted-foreground/50"
                />
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full px-6 py-2.5 gradient-primary text-primary-foreground rounded-xl text-sm font-bold shadow-lg shadow-cyan-500/20"
                >
                  Join
                </motion.button>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
            <p className="text-xs text-muted-foreground">© 2026 <span className="brand-font">StudySphere</span>. All rights reserved. Designed with ❤️ by Harshit Kumar.</p>
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
              <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
              <Link to="/terms" className="hover:text-foreground transition-colors">Terms</Link>
              <Link to="/contact" className="hover:text-foreground transition-colors">Help Center</Link>
            </div>
          </div>
        </AnimatedSection>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [videoNotesModalOpen, setVideoNotesModalOpen] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className="min-h-screen bg-background overflow-hidden"
    >
      <style>{`
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      `}</style>
      <VideoToNotesModal open={videoNotesModalOpen} onOpenChange={setVideoNotesModalOpen} />
      <nav className="fixed top-0 w-full z-50 glass-card border-b border-white/10 dark:border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="StudySphere" className="w-9 h-9" />
            <span className="font-bold text-xl gradient-text brand-font">StudySphere</span>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            <ThemeToggle />
            <Link
              to="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Log In
            </Link>
            <MotionLink
              to="/signup"
              whileHover={{ scale: 1.05, boxShadow: "0 10px 30px -10px rgba(var(--primary), 0.5)" }}
              className="px-5 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20"
            >
              Get Started
            </MotionLink>
          </div>

          {/* Mobile Toggle */}
          <div className="flex md:hidden items-center gap-4">
            <ThemeToggle />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-secondary/50 text-foreground"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden glass-strong border-t border-white/10 overflow-hidden"
            >
              <div className="flex flex-col p-6 gap-4">
                <Link
                  to="/login"
                  className="text-base font-medium text-muted-foreground hover:text-foreground transition-colors py-2"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Log In
                </Link>
                <MotionLink
                  to="/signup"
                  whileHover={{ scale: 1.02 }}
                  className="w-full py-4 rounded-xl gradient-primary text-primary-foreground text-center font-bold shadow-lg shadow-primary/20"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Get Started
                </MotionLink>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <HeroSection onOpenModal={() => setVideoNotesModalOpen(true)} />
      <VideoNotesSection onOpenModal={() => setVideoNotesModalOpen(true)} />
      <AIVideoTutoringSection />
      <MultiplayerQuizSection />
      <FeaturesSection />
      <HowItWorksSection />
      <GamificationSection />
      <FAQSection />
      <FinalCTASection />
      <FooterSection />
    </motion.div>
  );
}
