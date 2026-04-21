import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { 
  Video, 
  FileText, 
  Brain, 
  Sparkles, 
  Download, 
  Play,
  ArrowRight,
  CheckCircle2,
  Zap,
  FileVideo,
  Mic
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface VideoToNotesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const steps = [
  {
    number: 1,
    title: "Upload Video",
    description: "Paste a YouTube URL or upload an MP4/MP3 file from your device.",
    icon: FileVideo,
    color: "from-rose-500 to-pink-500",
    details: ["Supports YouTube links", "Upload MP4, MP3, WAV", "Any lecture or video content"],
  },
  {
    number: 2,
    title: "AI Transcription",
    description: "Our AI extracts audio and converts speech to accurate text.",
    icon: Mic,
    color: "from-orange-500 to-red-500",
    details: ["Whisper AI for transcription", "High accuracy processing", "Handles multiple speakers"],
  },
  {
    number: 3,
    title: "Smart Analysis",
    description: "AI analyzes content to identify key concepts, definitions, and important points.",
    icon: Sparkles,
    color: "from-cyan-500 to-blue-500",
    details: ["Identifies main topics", "Extracts key definitions", "Creates summaries"],
  },
  {
    number: 4,
    title: "Generate Notes",
    description: "Content is formatted into structured, easy-to-read study notes.",
    icon: FileText,
    color: "from-violet-500 to-purple-500",
    details: ["Bullet points & sections", "Organized by topics", "Export to PDF"],
  },
  {
    number: 5,
    title: "Quiz Generation",
    description: "Automatically create quizzes to test your understanding.",
    icon: Brain,
    color: "from-green-500 to-emerald-500",
    details: ["Multiple choice questions", "Based on video content", "Instant feedback"],
  },
];

export function VideoToNotesModal({ open, onOpenChange }: VideoToNotesModalProps) {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-3xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-background to-background/80 border-rose-500/20 p-4 sm:p-6">
        <DialogHeader className="text-center pb-2 sm:pb-4">
          <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-rose-500 to-pink-500 mx-auto mb-3 sm:mb-4">
            <Video className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-rose-500 to-pink-500 bg-clip-text text-transparent">
            From Video to Smart Notes
          </DialogTitle>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Transform any video into structured study materials in minutes
          </p>
        </DialogHeader>

        <div className="space-y-4 sm:space-y-6 py-2 sm:py-4">
          {/* Overview */}
          <div className="glass-card rounded-xl p-3 sm:p-4 bg-rose-500/5 border-rose-500/10">
            <div className="flex items-start gap-3">
              <Zap className="w-5 h-5 text-rose-500 mt-1 shrink-0" />
              <div>
                <h4 className="font-semibold text-foreground text-sm sm:text-base">How It Works</h4>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Upload any video or paste a YouTube link. Our AI will transcribe, analyze, 
                  and convert the content into beautifully formatted study notes with optional quizzes.
                </p>
              </div>
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-3">
            <h4 className="font-semibold text-foreground flex items-center gap-2 text-sm sm:text-base">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-rose-500/20 flex items-center justify-center text-[10px] sm:text-xs">5</span>
              Processing Steps
            </h4>
            
            {steps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`relative rounded-xl border transition-all duration-300 cursor-pointer overflow-hidden
                  ${activeStep === index 
                    ? 'border-rose-500/30 bg-rose-500/5 shadow-lg shadow-rose-500/10' 
                    : 'border-border/50 bg-card/50 hover:bg-card'
                  }`}
                onClick={() => setActiveStep(activeStep === index ? -1 : index)}
              >
                <div className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4">
                  <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br ${step.color} flex items-center justify-center flex-shrink-0`}>
                    <step.icon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] sm:text-xs font-medium text-muted-foreground">Step {step.number}</span>
                    </div>
                    <h5 className="font-semibold text-foreground text-sm sm:text-base">{step.title}</h5>
                  </div>
                  {activeStep === index ? (
                    <CheckCircle2 className="w-5 h-5 text-rose-500" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
                
                <AnimatePresence>
                  {activeStep === index && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-3 sm:px-4 pb-3 sm:pb-4 pt-0">
                        <p className="text-xs sm:text-sm text-muted-foreground mb-3">{step.description}</p>
                        <div className="flex flex-wrap gap-2">
                          {step.details.map((detail, i) => (
                            <span 
                              key={i} 
                              className="text-[10px] sm:text-xs px-2 py-1 rounded-full bg-background border border-border"
                            >
                              {detail}
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="glass-card rounded-lg p-3 bg-cyan-500/5 border-cyan-500/10 flex items-center sm:block gap-3 sm:gap-0">
              <Download className="w-4 h-4 text-cyan-500 mb-0 sm:mb-1 shrink-0" />
              <p className="text-[10px] sm:text-xs font-medium">Export to PDF</p>
            </div>
            <div className="glass-card rounded-lg p-3 bg-green-500/5 border-green-500/10 flex items-center sm:block gap-3 sm:gap-0">
              <Brain className="w-4 h-4 text-green-500 mb-0 sm:mb-1 shrink-0" />
              <p className="text-[10px] sm:text-xs font-medium">Auto-Generated Quizzes</p>
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2 sm:pt-4">
            <Button 
              onClick={() => onOpenChange(false)}
              variant="outline" 
              className="w-full sm:flex-1 h-11 sm:h-10 text-sm"
            >
              Close
            </Button>
            <Button 
              onClick={() => {
                onOpenChange(false);
                window.location.href = '/signup';
              }}
              className="w-full sm:flex-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 h-11 sm:h-10 text-sm font-bold shadow-lg shadow-rose-500/20"
            >
              <Play className="w-4 h-4 mr-2" />
              Try Now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
