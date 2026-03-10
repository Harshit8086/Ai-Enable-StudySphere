import { useState, useEffect, useRef, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, Text, Environment, Sparkles, MeshDistortMaterial } from "@react-three/drei";
import * as THREE from "three";
import { 
  ChevronLeft, ChevronRight, Trophy, Target, XCircle, 
  CheckCircle2, RotateCcw, Loader2, Sparkles as SparklesIcon
} from "lucide-react";
import confetti from "canvas-confetti";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { quizAiApi, Quiz3DReviewData, Question3DData } from "@/lib/api/quizAi";

function QuestionCard({ data, isActive }: { data: Question3DData; isActive: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current && isActive) {
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  const color = data.isCorrect ? "#22c55e" : "#ef4444";
  const glowIntensity = isActive ? 0.5 : 0.2;

  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
      <mesh ref={meshRef}>
        <boxGeometry args={[3, 2, 0.2]} />
        <meshStandardMaterial 
          color={color} 
          emissive={color}
          emissiveIntensity={glowIntensity}
          transparent
          opacity={0.9}
          metalness={0.5}
          roughness={0.3}
        />
      </mesh>
      <Text
        position={[0, 0.3, 0.15]}
        fontSize={0.15}
        color="white"
        anchorX="center"
        anchorY="middle"
        maxWidth={2.5}
        textAlign="center"
      >
        {data.isCorrect ? "CORRECT" : "WRONG"}
      </Text>
      <Text
        position={[0, -0.3, 0.15]}
        fontSize={0.12}
        color="white"
        anchorX="center"
        anchorY="middle"
        maxWidth={2.5}
        textAlign="center"
      >
        {data.difficulty}
      </Text>
    </Float>
  );
}

function ParticleBackground() {
  return (
    <Sparkles
      count={100}
      scale={10}
      size={2}
      speed={0.5}
      color="#00d4ff"
    />
  );
}

function Scene({ data, currentIndex }: { data: Question3DData[]; currentIndex: number }) {
  const { camera } = useThree();
  
  useEffect(() => {
    camera.position.x = Math.sin(currentIndex * 0.5) * 0.5;
  }, [currentIndex, camera]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <directionalLight position={[-5, 5, 5]} intensity={0.5} />
      <ParticleBackground />
      
      {data.map((q, idx) => (
        <QuestionCard 
          key={q.questionId} 
          data={q} 
          isActive={idx === currentIndex}
        />
      ))}
    </>
  );
}

export default function Quiz3DReviewPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<Quiz3DReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showScore, setShowScore] = useState(false);

  useEffect(() => {
    if (attemptId) {
      fetch3DData();
    }
  }, [attemptId]);

  useEffect(() => {
    if (data && !showScore) {
      const timer = setTimeout(() => setShowScore(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [data]);

  const fetch3DData = async () => {
    try {
      const res = await quizAiApi.get3DReviewData(Number(attemptId));
      setData(res.data);
      if (res.data.accuracyPercentage > 80) {
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
      }
    } catch (err) {
      toast.error("Failed to load 3D review data");
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (data && currentIndex < data.questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-screen">
          <Loader2 className="animate-spin text-primary" size={48} />
        </div>
      </AppLayout>
    );
  }

  if (!data) {
    return (
      <AppLayout>
        <div className="text-center py-16">
          <p className="text-muted-foreground">No data available</p>
        </div>
      </AppLayout>
    );
  }

  const currentQuestion = data.questions[currentIndex];

  return (
    <AppLayout>
      <div className="h-[70vh] relative">
        <Canvas camera={{ position: [0, 0, 5], fov: 50 }}>
          <Scene data={data.questions} currentIndex={currentIndex} />
        </Canvas>

        {/* Score Overlay */}
        <AnimatePresence>
          {showScore && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 glass-strong rounded-2xl px-8 py-4 border border-border/50"
            >
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-green-400">{data.correctCount}</p>
                  <p className="text-xs text-muted-foreground">Correct</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-red-400">{data.wrongCount}</p>
                  <p className="text-xs text-muted-foreground">Wrong</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold gradient-text">{data.accuracyPercentage?.toFixed(0)}%</p>
                  <p className="text-xs text-muted-foreground">Accuracy</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Question Info */}
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-24 left-1/2 -translate-x-1/2 glass-strong rounded-xl px-6 py-4 border border-border/50 text-center max-w-md"
        >
          <p className="text-sm text-muted-foreground mb-1">
            Question {currentIndex + 1} of {data.totalQuestions}
          </p>
          <div className="flex items-center justify-center gap-2">
            <span className={`px-3 py-1 rounded-full text-xs ${
              currentQuestion.difficulty === "EASY" ? "bg-green-500/20 text-green-400" :
              currentQuestion.difficulty === "MEDIUM" ? "bg-yellow-500/20 text-yellow-400" :
              "bg-red-500/20 text-red-400"
            }`}>
              {currentQuestion.difficulty}
            </span>
            <span className="text-muted-foreground">•</span>
            <span className="text-sm text-muted-foreground">{currentQuestion.topicName}</span>
          </div>
        </motion.div>

        {/* Navigation */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={handlePrev}
            disabled={currentIndex === 0}
          >
            <ChevronLeft size={20} />
          </Button>
          <div className="flex gap-1">
            {data.questions.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`w-3 h-3 rounded-full transition-all ${
                  idx === currentIndex 
                    ? "bg-primary scale-125" 
                    : data.questions[idx].isCorrect 
                      ? "bg-green-400" 
                      : "bg-red-400"
                }`}
              />
            ))}
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={handleNext}
            disabled={currentIndex === data.questions.length - 1}
          >
            <ChevronRight size={20} />
          </Button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-center gap-4 mt-6">
        <Button variant="outline" onClick={() => navigate("/quiz/history")}>
          <RotateCcw size={18} className="mr-2" />
          Back to History
        </Button>
        <Button onClick={() => navigate(`/quiz/history/${attemptId}`)}>
          <SparklesIcon size={18} className="mr-2" />
          View Detailed Review
        </Button>
      </div>
    </AppLayout>
  );
}
