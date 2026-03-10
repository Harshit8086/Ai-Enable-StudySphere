import { useRef, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useInView, AnimatePresence } from "framer-motion";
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

const features = [
  {
    icon: FileVideo,
    title: "AI Video to Notes & Quizzes",
    desc: "Convert any YouTube video or lecture into structured study notes and dynamic quizzes instantly. Never transcribe manually again.",
    gradient: "from-rose-500 to-pink-500"
  },
  {
    icon: Gamepad2,
    title: "50-Player Multiplayer Quiz",
    desc: "Challenge friends in real-time! Up to 50 players compete simultaneously in thrilling quiz battles.",
    gradient: "from-violet-500 to-purple-500"
  },
  {
    icon: Cpu,
    title: "AI-Generated Questions",
    desc: "Every quiz features unique questions powered by advanced AI. No two quizzes are ever the same!",
    gradient: "from-cyan-500 to-blue-500"
  },
  {
    icon: Timer,
    title: "30-Second Timed Rounds",
    desc: "Feel the pressure! Answer questions in 30 seconds. Auto-advance ensures fair gameplay for everyone.",
    gradient: "from-orange-500 to-red-500"
  },
  {
    icon: Brain,
    title: "Smart AI Study Planner",
    desc: "Get personalized study plans powered by advanced AI that adapts to your learning style and schedule.",
    gradient: "from-cyan-500 to-blue-500"
  },
  {
    icon: BarChart3,
    title: "Real-Time Progress Analytics",
    desc: "Track your progress with detailed insights, heatmaps, and performance trends across all subjects.",
    gradient: "from-purple-500 to-pink-500"
  },
  {
    icon: Brain,
    title: "AI Quiz Generator",
    desc: "Generate personalized quizzes powered by AI. Test your knowledge with adaptive difficulty and instant results.",
    gradient: "from-green-500 to-emerald-500"
  },
  {
    icon: Trophy,
    title: "Gamified Learning System",
    desc: "Earn XP, unlock badges, and level up as you master your subjects. Make learning fun!",
    gradient: "from-orange-500 to-amber-500"
  },
  {
    icon: Flame,
    title: "Streak & XP Tracking",
    desc: "Maintain daily streaks and accumulate XP. Never lose your momentum with smart reminders.",
    gradient: "from-red-500 to-rose-500"
  },
  {
    icon: Lightbulb,
    title: "Smart Revision System",
    desc: "AI-powered spaced repetition ensures you remember what you learn for longer periods.",
    gradient: "from-yellow-500 to-orange-500"
  },
];

const howItWorks = [
  { step: 1, title: "Join or Create Room", desc: "Create a quiz room or join an existing one with a room code", icon: Gamepad2 },
  { step: 2, title: "Wait for Players", desc: "Up to 50 players can join. Host starts when ready!", icon: Users },
  { step: 3, title: "Answer & Compete", desc: "30 seconds per question. AI generates unique questions every time", icon: Timer },
  { step: 4, title: "Win & Earn XP", desc: "Climb the leaderboard and earn XP for every correct answer!", icon: Trophy },
];

const stats = [
  { value: "50", label: "Players per Room", icon: Users },
  { value: "30s", label: "Per Question", icon: Timer },
  { value: "AI+", label: "Generated Questions", icon: Cpu },
  { value: "4.9", label: "App Rating", icon: Star },
];

function AnimatedSection({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function FeatureCard({ feature, index }: { feature: typeof features[0]; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      whileHover={{ y: -8, transition: { duration: 0.2 } }}
      className="glass-card rounded-2xl p-8 group cursor-pointer relative overflow-hidden"
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-300`} />
      <div className={`relative w-14 h-14 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
        <feature.icon size={28} className="text-white" />
      </div>
      <h3 className="text-xl font-bold text-foreground mb-3">{feature.title}</h3>
      <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
      <div className={`absolute -bottom-2 -right-2 w-24 h-24 bg-gradient-to-br ${feature.gradient} opacity-10 rounded-full blur-2xl`} />
    </motion.div>
  );
}

function HowItWorksStep({ step, index }: { step: typeof howItWorks[0]; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.2, duration: 0.5 }}
      className="flex gap-6 items-start"
    >
      <div className="flex-shrink-0 relative">
        <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center relative z-10">
          <span className="text-2xl font-bold text-primary-foreground">{step.step}</span>
        </div>
        {index < howItWorks.length - 1 && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 w-0.5 h-16 bg-gradient-to-b from-cyan-500 to-purple-500" />
        )}
      </div>
      <div className="pt-2">
        <div className="flex items-center gap-3 mb-2">
          <step.icon size={20} className="text-cyan-400" />
          <h3 className="text-xl font-bold text-foreground">{step.title}</h3>
        </div>
        <p className="text-muted-foreground">{step.desc}</p>
      </div>
    </motion.div>
  );
}

function GamificationPreview() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="glass-card rounded-3xl p-8 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded-full blur-3xl" />

        <div className="flex items-center gap-6 mb-8">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl gradient-primary flex items-center justify-center">
              <Award size={40} className="text-primary-foreground" />
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-yellow-500 flex items-center justify-center text-xs font-bold text-black">
              12
            </div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Current Level</p>
            <h3 className="text-2xl font-bold text-foreground">Scholar</h3>
            <p className="text-sm text-cyan-400">2,450 / 3,000 XP</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-muted-foreground">Progress to Level 13</span>
              <span className="text-cyan-400">82%</span>
            </div>
            <div className="h-3 bg-secondary rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: "82%" }}
                viewport={{ once: true }}
                transition={{ duration: 1, delay: 0.3 }}
                className="h-full gradient-primary rounded-full"
              />
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            {["Math Master", "Week Warrior", "Early Bird"].map((badge) => (
              <div key={badge} className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/50 text-xs text-muted-foreground">
                <Star size={12} className="text-yellow-400" />
                {badge}
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="glass-card rounded-2xl p-6 flex items-center gap-4"
        >
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
            <Flame size={28} className="text-white" />
          </div>
          <div>
            <p className="text-3xl font-bold text-foreground">42</p>
            <p className="text-muted-foreground">Day Streak 🔥</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="glass-card rounded-2xl p-6 flex items-center gap-4"
        >
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-yellow-500 to-amber-500 flex items-center justify-center">
            <Zap size={28} className="text-white" />
          </div>
          <div>
            <p className="text-3xl font-bold text-foreground">12,450</p>
            <p className="text-muted-foreground">Total XP</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6 }}
          className="glass-card rounded-2xl p-6 flex items-center gap-4"
        >
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Target size={28} className="text-white" />
          </div>
          <div>
            <p className="text-3xl font-bold text-foreground">28</p>
            <p className="text-muted-foreground">Achievements Unlocked</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function AnalyticsPreview() {
  return (
    <div className="glass-card rounded-3xl p-8 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-cyan-500/10 to-purple-500/10 rounded-full blur-3xl" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="col-span-2"
        >
          <h4 className="text-lg font-semibold text-foreground mb-4">Weekly Study Hours</h4>
          <div className="flex items-end gap-3 h-40">
            {[65, 80, 45, 90, 70, 85, 55].map((height, i) => (
              <motion.div
                key={i}
                initial={{ height: 0 }}
                whileInView={{ height: `${height}%` }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="flex-1 rounded-t-lg gradient-primary relative"
              >
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 text-xs text-muted-foreground">
                  {["M", "T", "W", "T", "F", "S", "S"][i]}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
        >
          <h4 className="text-lg font-semibold text-foreground mb-4">Subject Distribution</h4>
          <div className="relative w-32 h-32 mx-auto">
            <svg viewBox="0 0 100 100" className="rotate-90">
              <circle cx="50" cy="50" r="40" fill="none" stroke="#1e293b" strokeWidth="12" />
              <circle cx="50" cy="50" r="40" fill="none" stroke="#00d4ff" strokeWidth="12" strokeDasharray="150.8 251.2" />
              <circle cx="50" cy="50" r="40" fill="none" stroke="#a855f7" strokeWidth="12" strokeDasharray="62.8 251.2" strokeDashoffset="-150.8" />
              <circle cx="50" cy="50" r="40" fill="none" stroke="#22c55e" strokeWidth="12" strokeDasharray="37.7 251.2" strokeDashoffset="-213.6" />
            </svg>
          </div>
          <div className="space-y-2 mt-4">
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full bg-cyan-400" />
              <span className="text-muted-foreground">Math 60%</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full bg-purple-400" />
              <span className="text-muted-foreground">Physics 25%</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <span className="text-muted-foreground">Other 15%</span>
            </div>
          </div>
        </motion.div>
      </div>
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

function MultiplayerQuizSection() {
  return (
    <section className="py-24 px-6 bg-gradient-to-b from-transparent via-violet-500/10 to-transparent">
      <div className="max-w-6xl mx-auto">
        <AnimatedSection className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-violet-500/20 text-violet-400 text-sm mb-6">
            <Gamepad2 size={14} />
            New Feature
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Multiplayer <span className="text-gradient-hero">Quiz Arena</span>
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto px-4">
            Challenge up to 50 players in real-time! AI generates unique questions for every game.
          </p>
        </AnimatedSection>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="glass-card rounded-2xl p-6 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center mx-auto mb-4">
              <Users size={32} className="text-white" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">Up to 50 Players</h3>
            <p className="text-muted-foreground">Create rooms and invite friends. Compete together in real-time!</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="glass-card rounded-2xl p-6 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center mx-auto mb-4">
              <Cpu size={32} className="text-white" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">AI-Generated</h3>
            <p className="text-muted-foreground">Every question is unique! 80% new questions each quiz, 20% review.</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="glass-card rounded-2xl p-6 text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center mx-auto mb-4">
              <Timer size={32} className="text-white" />
            </div>
            <h3 className="text-xl font-bold text-foreground mb-2">30s Per Question</h3>
            <p className="text-muted-foreground">Fast-paced gameplay with countdown timer and audio alerts.</p>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="mt-12 text-center"
        >
          <Link
            to="/multiplayer"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 text-white font-semibold text-lg hover:opacity-90 transition-all hover:scale-105"
          >
            <Play size={20} />
            Start Multiplayer Quiz
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

interface VideoNotesSectionProps {
  onOpenModal: () => void;
}

function VideoNotesSection({ onOpenModal }: VideoNotesSectionProps) {
  return (
    <section id="video-to-notes" className="py-24 px-6 bg-gradient-to-b from-transparent via-rose-500/5 to-transparent border-t border-white/5">
      <div className="max-w-4xl mx-auto text-center">
        <AnimatedSection className="mb-12">
          <Link
            to="#"
            onClick={(e) => { e.preventDefault(); onOpenModal(); }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-500/20 text-rose-400 text-sm mb-6 cursor-pointer hover:bg-rose-500/30 transition-colors"
          >
            <Youtube size={14} />
            Brand New Feature
          </Link>
          <h2
            className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-6 cursor-pointer hover:text-primary transition-colors"
            onClick={() => onOpenModal()}
          >
            From Video to <span className="text-gradient-hero">Smart Notes</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Transform any video into structured study materials instantly. No more manual note-taking.
          </p>
        </AnimatedSection>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <button
            onClick={() => onOpenModal()}
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white font-semibold text-lg hover:opacity-90 transition-all hover:scale-105 shadow-xl shadow-rose-500/20"
          >
            <Play size={20} />
            See How It Works
          </button>
          <Link
            to="/study-flow"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl glass-card text-foreground font-semibold text-lg hover:bg-white/10 transition-all"
          >
            <Youtube size={20} />
            Try Now
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

const faqs = [
  { q: "Is the Video to Notes feature free?", a: "Yes! You can process basic videos for free with an introductory allowance, letting you test out our AI capabilities before upgrading." },
  { q: "What types of files can I upload for notes?", a: "We support direct YouTube links, as well as MP4, MKV, MP3, and WAV files up to 100MB in size." },
  { q: "How many players can join a multiplayer quiz?", a: "Up to 50 players can join a single real-time quiz room to compete with live leaderboards and countdowns." },
  { q: "Can I download my AI generated notes?", a: "Absolutely. With a single click you can export your structured notes to a beautiful, formatted PDF." },
  { q: "Do I need to create an account?", a: "To save your study history, maintain your streaks, and keep your generated PDFs, a free account is highly recommended." },
];

function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <section className="py-32 px-6 bg-gradient-to-b from-transparent via-cyan-500/5 to-transparent">
      <div className="max-w-4xl mx-auto">
        <AnimatedSection className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-6">
            Frequently Asked <span className="gradient-text">Questions</span>
          </h2>
          <p className="text-lg text-muted-foreground">Everything you need to know about StudySphere</p>
        </AnimatedSection>

        <div className="space-y-4">
          {faqs.map((faq, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="border border-white/10 rounded-2xl glass-card overflow-hidden"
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
  return (
    <section className="py-32 px-6 bg-gradient-to-b from-transparent via-primary/5 to-transparent">
      <div className="max-w-7xl mx-auto">
        <AnimatedSection className="text-center mb-16 sm:mb-20">
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Powerful <span className="gradient-text">Features</span>
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto px-4">
            Everything you need to transform your study habits and achieve academic success
          </p>
        </AnimatedSection>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <FeatureCard key={feature.title} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  return (
    <section className="py-32 px-6">
      <div className="max-w-4xl mx-auto">
        <AnimatedSection className="text-center mb-16 sm:mb-20">
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            How It <span className="gradient-text">Works</span>
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto px-4">
            Get started in minutes with our simple four-step process
          </p>
        </AnimatedSection>

        <div className="space-y-8">
          {howItWorks.map((step, index) => (
            <HowItWorksStep key={step.step} step={step} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

function GamificationSection() {
  return (
    <section className="py-32 px-6 bg-gradient-to-b from-transparent via-purple-500/5 to-transparent">
      <div className="max-w-7xl mx-auto">
        <AnimatedSection className="text-center mb-16">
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

function AnalyticsSection() {
  return (
    <section className="py-32 px-6">
      <div className="max-w-7xl mx-auto">
        <AnimatedSection className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Smart <span className="gradient-text">Analytics</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Gain deep insights into your study patterns and optimize your performance
          </p>
        </AnimatedSection>

        <AnalyticsPreview />
      </div>
    </section>
  );
}

function FinalCTASection() {
  return (
    <section className="py-32 px-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/10 to-transparent" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-500/20 rounded-full blur-[120px]" />

      <div className="max-w-4xl mx-auto text-center relative z-10">
        <AnimatedSection>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Ready to Upgrade Your <span className="gradient-text">Study System?</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-10">
            Join thousands of students already using StudySphere to achieve their academic goals
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/signup"
              className="flex items-center gap-2 px-10 py-5 rounded-xl gradient-primary text-primary-foreground font-semibold text-lg hover:opacity-90 transition-all glow-cyan hover:scale-105"
            >
              Start Conquering Your Studies <ArrowRight size={20} />
            </Link>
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

function StatsSection() {
  return (
    <section className="py-20 px-6 border-y border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12 lg:gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="text-center group"
            >
              <div className="mb-4 inline-flex p-3 rounded-2xl bg-cyan-500/5 border border-cyan-500/10 group-hover:bg-cyan-500/10 group-hover:border-cyan-500/20 transition-all">
                <stat.icon size={28} className="text-cyan-400" />
              </div>
              <p className="text-4xl sm:text-5xl font-bold gradient-text mb-2 tracking-tight">{stat.value}</p>
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
      aria-label="Toggle theme"
    >
      {isDark ? (
        <Sun size={18} className="text-yellow-400" />
      ) : (
        <Moon size={18} className="text-slate-600" />
      )}
    </button>
  );
}

function FooterSection() {
  return (
    <footer className="py-16 px-6 bg-gradient-to-t from-primary/5 to-transparent border-t border-white/5">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 lg:col-span-1">
            <div className="flex items-center gap-3 mb-6">
              <img src="/logo.png" alt="StudySphere" className="w-10 h-10" />
              <span className="font-bold text-xl gradient-text">StudySphere</span>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed mb-6">
              Empowering students with AI-driven insights, gamified learning, and real-time multiplayer challenges.
              Join the future of education.
            </p>
            <div className="flex items-center gap-4">
              <a href="https://github.com/Harshit8086" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-xl bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
              </a>
              <a href="https://www.linkedin.com/in/harshit-kumar-b16a57282/" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-xl bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-bold text-foreground mb-6">Product</h4>
            <ul className="space-y-4 text-sm">
              <li><Link to="/quiz" className="text-muted-foreground hover:text-primary transition-colors">AI Quiz</Link></li>
              <li><Link to="/multiplayer" className="text-muted-foreground hover:text-primary transition-colors">Multiplayer</Link></li>
              <li><Link to="/assistant" className="text-muted-foreground hover:text-primary transition-colors">AI Assistant</Link></li>
              <li><Link to="/analytics" className="text-muted-foreground hover:text-primary transition-colors">Analytics</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-foreground mb-6">Company</h4>
            <ul className="space-y-4 text-sm">
              <li><Link to="/about" className="text-muted-foreground hover:text-primary transition-colors">About Us</Link></li>
              <li><Link to="/privacy" className="text-muted-foreground hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="text-muted-foreground hover:text-primary transition-colors">Terms of Service</Link></li>
              <li><Link to="/contact" className="text-muted-foreground hover:text-primary transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-foreground mb-6">Newsletter</h4>
            <p className="text-muted-foreground text-sm mb-4">Stay updated with our latest features.</p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Email address"
                className="flex-1 bg-secondary/50 border border-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
              <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity">
                Join
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-border/30 pt-8 flex flex-col sm:row items-center justify-between gap-6 text-center sm:text-left">
          <p className="text-xs text-muted-foreground">© 2026 StudySphere. All rights reserved. Designed with ❤️ by Harshit Kumar.</p>
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
            <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-foreground transition-colors">Terms</Link>
            <Link to="/contact" className="hover:text-foreground transition-colors">Help Center</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [videoNotesModalOpen, setVideoNotesModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background grid-pattern overflow-hidden">
      <VideoToNotesModal open={videoNotesModalOpen} onOpenChange={setVideoNotesModalOpen} />
      <nav className="fixed top-0 w-full z-50 glass-card border-b border-white/10 dark:border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="StudySphere" className="w-9 h-9" />
            <span className="font-bold text-xl gradient-text">StudySphere</span>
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
            <Link
              to="/signup"
              className="px-5 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-primary/20"
            >
              Get Started
            </Link>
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
                <Link
                  to="/signup"
                  className="w-full py-4 rounded-xl gradient-primary text-primary-foreground text-center font-bold shadow-lg shadow-primary/20"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <HeroSection onOpenModal={() => setVideoNotesModalOpen(true)} />
      <VideoNotesSection onOpenModal={() => setVideoNotesModalOpen(true)} />
      <MultiplayerQuizSection />
      <StatsSection />
      <FeaturesSection />
      <HowItWorksSection />
      <GamificationSection />
      <AnalyticsSection />
      <FAQSection />
      <FinalCTASection />
      <FooterSection />
    </div>
  );
}
