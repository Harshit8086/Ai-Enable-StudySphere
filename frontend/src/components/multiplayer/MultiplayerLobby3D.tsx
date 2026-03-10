import { useRef, useMemo, useState, useEffect, useCallback } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Float,
  Text,
  MeshTransmissionMaterial,
  Environment,
  Sparkles,
  Float as DreiFloat,
  Billboard,
  useTexture,
  RoundedBox,
  Sphere,
  Ring,
  Torus,
  Line,
  Points,
  PointMaterial,
  Trail,
  MeshDistortMaterial,
  GradientTexture,
} from "@react-three/drei";
import * as THREE from "three";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, User, Users, Play, Loader2, Wifi, WifiOff, Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface Player {
  id: number;
  name: string;
  score?: number;
  correctAnswers?: number;
  avatarUrl?: string;
}

interface MultiplayerLobby3DProps {
  players: Player[];
  hostId: number;
  currentUserId?: number;
  maxPlayers?: number;
  isHost?: boolean;
  questionsReady?: boolean;
  isStarting?: boolean;
  onStartGame?: () => void;
  onLeave?: () => void;
  isConnected?: boolean;
  roomCode?: string;
  roomName?: string;
  subjectName?: string;
  difficulty?: string;
  numberOfQuestions?: number;
}

function getAvatarColor(index: number): string {
  const colors = [
    "#ff6b6b",
    "#feca57",
    "#48dbfb",
    "#1dd1a1",
    "#5f27cd",
    "#ff9ff3",
    "#54a0ff",
    "#00d2d3",
    "#ff9f43",
    "#ee5a24",
  ];
  return colors[index % colors.length];
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function calculatePosition(index: number, total: number, radius: number = 8): THREE.Vector3 {
  if (total <= 1) return new THREE.Vector3(0, 0, 0);
  
  const phi = Math.acos(-1 + (2 * index) / total);
  const theta = Math.sqrt(total * Math.PI) * phi;
  
  const x = radius * Math.cos(theta) * Math.sin(phi);
  const y = radius * Math.sin(theta) * Math.sin(phi) * 0.5;
  const z = radius * Math.cos(phi);
  
  return new THREE.Vector3(x, y, z);
}

function PlayerAvatar({
  player,
  index,
  totalPlayers,
  isHost,
  isCurrentUser,
}: {
  player: Player;
  index: number;
  totalPlayers: number;
  isHost: boolean;
  isCurrentUser: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  
  const position = useMemo(
    () => calculatePosition(index, totalPlayers),
    [index, totalPlayers]
  );
  
  const color = getAvatarColor(index);
  const floatOffset = useRef(Math.random() * Math.PI * 2);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y = position.y + Math.sin(state.clock.elapsedTime * 0.5 + floatOffset.current) * 0.15;
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3 + index) * 0.1;
    }
  });

  return (
    <group position={position}>
      <Float
        speed={1.5}
        rotationIntensity={0.2}
        floatIntensity={0.3}
        floatingRange={[-0.1, 0.1]}
      >
        <group
          ref={meshRef}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
        >
          <mesh>
            <cylinderGeometry args={[0.6, 0.6, 0.08, 32]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={hovered ? 0.5 : 0.2}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
          
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.1, 32]} />
            <meshStandardMaterial
              color="#1a1a2e"
              metalness={0.9}
              roughness={0.1}
            />
          </mesh>
          
          <mesh position={[0, 0.16, 0]}>
            <circleGeometry args={[0.4, 32]} />
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.3}
            />
          </mesh>
          
          <Text
            position={[0, -1, 0]}
            fontSize={0.25}
            color="white"
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.02}
            outlineColor="#000000"
          >
            {getInitials(player.name)}
          </Text>
          
          <Text
            position={[0, -1.4, 0]}
            fontSize={0.15}
            color={isCurrentUser ? "#00ff88" : "#ffffff"}
            anchorX="center"
            anchorY="middle"
            outlineWidth={0.015}
            outlineColor="#000000"
          >
            {player.name.length > 10 ? player.name.slice(0, 10) + "..." : player.name}
          </Text>
          
          {isHost && (
            <group position={[0, 1, 0]}>
              <mesh>
                <coneGeometry args={[0.2, 0.3, 4]} />
                <meshStandardMaterial
                  color="#ffd700"
                  emissive="#ffd700"
                  emissiveIntensity={0.5}
                  metalness={0.8}
                  roughness={0.2}
                />
              </mesh>
              <pointLight color="#ffd700" intensity={1} distance={3} />
            </group>
          )}
          
          {isCurrentUser && (
            <mesh position={[0, 0, -0.1]}>
              <ringGeometry args={[0.65, 0.75, 32]} />
              <meshStandardMaterial
                color="#00ff88"
                emissive="#00ff88"
                emissiveIntensity={0.8}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
        </group>
      </Float>
    </group>
  );
}

function CentralPlatform({ isStarting }: { isStarting: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.2;
    }
  });

  return (
    <group position={[0, -2, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <circleGeometry args={[3, 64]} />
        <meshStandardMaterial
          color="#0a0a1a"
          metalness={0.9}
          roughness={0.1}
          transparent
          opacity={0.8}
        />
      </mesh>
      
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[2.5, 2.7, 64]} />
        <meshStandardMaterial
          color="#6366f1"
          emissive="#6366f1"
          emissiveIntensity={isStarting ? 1 : 0.3}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
      
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[1.5, 1.6, 64]} />
        <meshStandardMaterial
          color="#8b5cf6"
          emissive="#8b5cf6"
          emissiveIntensity={isStarting ? 1 : 0.2}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
      
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh
          key={i}
          rotation={[-Math.PI / 2, 0, (i * Math.PI * 2) / 6]}
          position={[0, 0.03, 0]}
        >
          <boxGeometry args={[0.1, 0.02, 1]} />
          <meshStandardMaterial
            color="#6366f1"
            emissive="#6366f1"
            emissiveIntensity={0.5}
          />
        </mesh>
      ))}
    </group>
  );
}

function ParticleField() {
  const points = useMemo(() => {
    const positions = new Float32Array(300 * 3);
    for (let i = 0; i < 300; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    return positions;
  }, []);

  const ref = useRef<THREE.Points>(null);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.02;
    }
  });

  return (
    <Points ref={ref} positions={points} stride={3} frustumCulled={false}>
      <PointMaterial
        transparent
        color="#6366f1"
        size={0.05}
        sizeAttenuation={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </Points>
  );
}

function LightBeams() {
  return (
    <>
      <pointLight position={[0, -3, 0]} color="#6366f1" intensity={2} distance={15} />
      <pointLight position={[5, 5, 5]} color="#8b5cf6" intensity={1} distance={20} />
      <pointLight position={[-5, 5, -5]} color="#06b6d4" intensity={1} distance={20} />
      <ambientLight intensity={0.2} />
    </>
  );
}

function CameraController({ isStarting, playerCount, maxPlayers }: { isStarting: boolean; playerCount: number; maxPlayers: number }) {
  const { camera } = useThree();
  const targetPosition = useRef(new THREE.Vector3(0, 2, 15));
  const targetLookAt = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (isStarting) {
      targetPosition.current.set(0, 5, 8);
    } else {
      const zoom = Math.max(0, (playerCount / maxPlayers) * 5);
      targetPosition.current.set(0, 2 + zoom, 15 - zoom * 2);
    }
  }, [isStarting, playerCount, maxPlayers]);

  useFrame(() => {
    camera.position.lerp(targetPosition.current, 0.02);
    camera.lookAt(targetLookAt.current);
  });

  return null;
}

function Scene({
  players,
  hostId,
  currentUserId,
  maxPlayers,
  isStarting,
}: {
  players: Player[];
  hostId: number;
  currentUserId?: number;
  maxPlayers: number;
  isStarting: boolean;
}) {
  return (
    <>
      <CameraController isStarting={isStarting} playerCount={players.length} maxPlayers={maxPlayers} />
      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={5}
        maxDistance={25}
        autoRotate
        autoRotateSpeed={0.3}
        maxPolarAngle={Math.PI / 1.5}
        minPolarAngle={Math.PI / 4}
      />
      
      <fog attach="fog" args={["#0a0a1a", 10, 40]} />
      <color attach="background" args={["#0a0a1a"]} />
      
      <LightBeams />
      <ParticleField />
      <CentralPlatform isStarting={isStarting} />
      
      <Sparkles
        count={100}
        scale={20}
        size={2}
        speed={0.3}
        color="#6366f1"
      />
      
      {players.map((player, index) => (
        <PlayerAvatar
          key={player.id}
          player={player}
          index={index}
          totalPlayers={players.length}
          isHost={player.id === hostId}
          isCurrentUser={player.id === currentUserId}
        />
      ))}
    </>
  );
}

export default function MultiplayerLobby3D({
  players,
  hostId,
  currentUserId,
  maxPlayers = 50,
  isHost,
  questionsReady,
  isStarting,
  onStartGame,
  onLeave,
  isConnected,
  roomCode,
  roomName,
  subjectName,
  difficulty,
  numberOfQuestions,
}: MultiplayerLobby3DProps) {
  const [showJoinNotification, setShowJoinNotification] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const prevPlayerCount = useRef(players.length);

  useEffect(() => {
    if (players.length > prevPlayerCount.current) {
      const newPlayer = players[players.length - 1];
      setShowJoinNotification(newPlayer.name);
      setTimeout(() => setShowJoinNotification(null), 3000);
    }
    prevPlayerCount.current = players.length;
  }, [players.length]);

  const handleCopyCode = () => {
    if (roomCode) {
      navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="relative w-full h-screen bg-gradient-to-b from-[#0a0a1a] to-[#1a1a3a] overflow-hidden">
      <div className="absolute inset-0 z-0">
        <Canvas
          camera={{ position: [0, 2, 15], fov: 60 }}
          gl={{ antialias: true, alpha: false }}
          dpr={[1, 2]}
        >
          <Scene
            players={players}
            hostId={hostId}
            currentUserId={currentUserId}
            maxPlayers={maxPlayers}
            isStarting={isStarting || false}
          />
        </Canvas>
      </div>

      <div className="absolute inset-0 z-10 pointer-events-none">
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-strong rounded-2xl p-4 border border-purple-500/30"
          >
            <div className="flex items-center gap-3">
              <div className={cn(
                "flex items-center gap-2 text-sm",
                isConnected ? "text-green-400" : "text-red-400"
              )}>
                {isConnected ? <Wifi size={16} /> : <WifiOff size={16} />}
                {isConnected ? "Connected" : "Disconnected"}
              </div>
            </div>
            <div className="mt-2">
              <div className="flex items-center gap-2 text-sm text-gray-300 mb-1">
                <Users size={14} />
                <span>{players.length} / {maxPlayers} Players</span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-purple-500 to-cyan-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${(players.length / maxPlayers) * 100}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-strong rounded-2xl px-6 py-3 border border-purple-500/30 text-center pointer-events-auto"
          >
            <p className="text-xs text-gray-400 mb-1">Room Code</p>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-mono font-bold tracking-widest text-white">
                {roomCode || "------"}
              </span>
              <button
                onClick={handleCopyCode}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              >
                {copied ? (
                  <Check size={16} className="text-green-400" />
                ) : (
                  <Copy size={16} className="text-gray-400" />
                )}
              </button>
            </div>
            <div className="flex items-center justify-center gap-2 mt-2 text-xs text-gray-400">
              <span className={cn(
                "px-2 py-0.5 rounded-full",
                difficulty === "EASY" && "bg-green-500/20 text-green-400",
                difficulty === "MEDIUM" && "bg-yellow-500/20 text-yellow-400",
                difficulty === "HARD" && "bg-red-500/20 text-red-400",
              )}>
                {difficulty || "EASY"}
              </span>
              <span>•</span>
              <span>{subjectName || "General"}</span>
              <span>•</span>
              <span>{numberOfQuestions || 10} Qs</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-strong rounded-2xl p-4 border border-purple-500/30"
          >
            <div className="flex items-center gap-2 text-sm text-gray-300">
              <Crown size={16} className="text-yellow-400" />
              <span>Host: {players.find(p => p.id === hostId)?.name || "Unknown"}</span>
            </div>
          </motion.div>
        </div>

        <AnimatePresence>
          {showJoinNotification && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -50, scale: 0.8 }}
              className="absolute bottom-24 left-1/2 -translate-x-1/2 glass-strong rounded-full px-6 py-3 border border-green-500/30"
            >
              <p className="text-white font-medium">
                <span className="text-green-400">{showJoinNotification}</span> joined the arena!
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {isHost && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex pointer-events-auto items-center gap-4"
          >
            {!questionsReady ? (
              <div className="flex items-center gap-2 text-yellow-400">
                <Loader2 className="animate-spin" size={20} />
                <span>Generating questions...</span>
              </div>
            ) : (
              <>
                <Button
                  onClick={onStartGame}
                  disabled={isStarting || players.length < 1}
                  size="lg"
                  className="gap-2 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white border-none shadow-lg shadow-purple-500/25"
                >
                  {isStarting ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Starting...
                    </>
                  ) : (
                    <>
                      <Play size={20} />
                      Start Game
                    </>
                  )}
                </Button>
                {players.length < 1 && (
                  <p className="text-sm text-yellow-400">Need at least 1 player to start</p>
                )}
              </>
            )}
          </motion.div>
        )}

        {!isHost && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-8 left-1/2 -translate-x-1/2"
          >
            <p className="text-gray-400 animate-pulse">
              Waiting for {players.find(p => p.id === hostId)?.name} to start the game...
            </p>
          </motion.div>
        )}
      </div>

      {isStarting && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-center"
          >
            <h2 className="text-6xl font-bold text-white mb-4">3</h2>
            <p className="text-xl text-gray-300">Get Ready!</p>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

function Button({
  children,
  onClick,
  disabled,
  size,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <motion.button
      whileHover={{ scale: disabled ? 1 : 1.05 }}
      whileTap={{ scale: disabled ? 1 : 0.95 }}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-full font-medium transition-all",
        size === "lg" && "px-8 py-4 text-lg",
        size === "md" && "px-6 py-3 text-base",
        size === "sm" && "px-4 py-2 text-sm",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      {children}
    </motion.button>
  );
}
