import { useRef, useMemo, useState, useCallback, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sphere, Html } from "@react-three/drei";
import * as THREE from "three";
import { subjectApi, Subject } from "@/lib/api/subjects";

interface SubjectWithProgress extends Subject {
  progress: number;
  completedTopics: number;
  totalTopics: number;
  studyHours: number;
}

function SubjectNode({ subject, position, onClick, isSelected }: {
  subject: SubjectWithProgress;
  position: [number, number, number];
  onClick: (s: SubjectWithProgress) => void;
  isSelected: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const scale = 0.15 + (subject.progress / 100) * 0.25;
  const color = new THREE.Color(subject.color);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 1.5 + position[0]) * 0.05;
      if (isSelected) {
        const pulse = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.1;
        meshRef.current.scale.setScalar(scale * pulse);
      }
    }
  });

  return (
    <group position={position}>
      <mesh ref={meshRef} scale={scale} onClick={(e) => { e.stopPropagation(); onClick(subject); }}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 1.5 : 0.6}
          transparent
          opacity={0.9}
        />
      </mesh>
      <mesh scale={scale * 1.4} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.9, 1.1, 32]} />
        <meshBasicMaterial color={color} transparent opacity={isSelected ? 0.5 : 0.15} side={THREE.DoubleSide} />
      </mesh>
      <Html position={[0, scale + 0.2, 0]} center distanceFactor={6}>
        <div className="text-xs font-medium text-foreground whitespace-nowrap pointer-events-none select-none px-2 py-0.5 rounded glass-strong">
          {subject.name}
        </div>
      </Html>
    </group>
  );
}

function WireSphere() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.1;
      ref.current.rotation.x += delta * 0.05;
    }
  });

  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[2, 2]} />
      <meshBasicMaterial color="hsl(190, 90%, 50%)" wireframe transparent opacity={0.08} />
    </mesh>
  );
}

function Particles() {
  const count = 200;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    return arr;
  }, []);

  const ref = useRef<THREE.Points>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.02;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.02} color="hsl(190, 90%, 60%)" transparent opacity={0.5} sizeAttenuation />
    </points>
  );
}

function Scene({ subjects, onSelectSubject, selectedSubject }: {
  subjects: SubjectWithProgress[];
  onSelectSubject: (s: SubjectWithProgress | null) => void;
  selectedSubject: SubjectWithProgress | null;
}) {
  const subjectPositions = useMemo(() => {
    return subjects.map((_, i) => {
      const phi = Math.acos(-1 + (2 * i + 1) / subjects.length);
      const theta = Math.sqrt(subjects.length * Math.PI) * phi;
      const r = 2.3;
      return [
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ] as [number, number, number];
    });
  }, [subjects]);

  return (
    <>
      <ambientLight intensity={0.3} />
      <pointLight position={[5, 5, 5]} intensity={0.8} color="hsl(190, 90%, 60%)" />
      <pointLight position={[-5, -5, -5]} intensity={0.4} color="hsl(270, 80%, 60%)" />
      <WireSphere />
      <Particles />
      {subjects.map((subject, i) => (
        <SubjectNode
          key={subject.id}
          subject={subject}
          position={subjectPositions[i]}
          onClick={onSelectSubject}
          isSelected={selectedSubject?.id === subject.id}
        />
      ))}
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.5} />
    </>
  );
}

function SubjectDetailPanel({ subject, onClose }: { subject: SubjectWithProgress; onClose: () => void }) {
  return (
    <div className="absolute right-4 top-4 w-72 glass-strong rounded-xl p-5 animate-scale-in z-10">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: subject.color }} />
          <h3 className="font-semibold text-foreground">{subject.name}</h3>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
      </div>
      <div className="space-y-3 text-sm">
        <div>
          <div className="flex justify-between text-muted-foreground mb-1">
            <span>Progress</span>
            <span className="text-primary font-mono">{subject.progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-secondary overflow-hidden">
            <div className="h-full rounded-full gradient-primary transition-all duration-700" style={{ width: `${subject.progress}%` }} />
          </div>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Topics</span>
          <span className="text-foreground font-mono">{subject.completedTopics}/{subject.totalTopics}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Study Hours</span>
          <span className="text-foreground font-mono">{subject.studyHours}h</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Target</span>
          <span className="text-foreground font-mono">{subject.targetDate}</span>
        </div>
      </div>
    </div>
  );
}

export default function StudySphere3D() {
  const [subjects, setSubjects] = useState<SubjectWithProgress[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<SubjectWithProgress | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const response = await subjectApi.getAll();
        const subjectsWithProgress: SubjectWithProgress[] = response.data.map((s, i) => ({
          ...s,
          progress: s.completionPercentage || 0,
          completedTopics: Math.floor((s.completionPercentage || 0) / 10),
          totalTopics: 10,
          studyHours: Math.random() * 20,
        }));
        setSubjects(subjectsWithProgress);
      } catch (error) {
        console.error("Failed to fetch subjects:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchSubjects();
  }, []);

  const handleSelect = useCallback((subject: SubjectWithProgress | null) => {
    setSelectedSubject((prev) => (prev?.id === subject?.id ? null : subject));
  }, []);

  if (loading) {
    return (
      <div className="relative w-full h-full min-h-[500px] flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[500px]">
      <Canvas camera={{ position: [0, 0, 5], fov: 60 }} dpr={[1, 1.5]}>
        <Scene subjects={subjects} onSelectSubject={handleSelect} selectedSubject={selectedSubject} />
      </Canvas>
      {selectedSubject && (
        <SubjectDetailPanel subject={selectedSubject} onClose={() => setSelectedSubject(null)} />
      )}
    </div>
  );
}
