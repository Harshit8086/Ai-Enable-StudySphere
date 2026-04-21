import { useRef, useState, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MeshDistortMaterial, Text } from "@react-three/drei";
import * as THREE from "three";

interface OrbitingRingProps {
  radius: number;
  speed: number;
  thickness: number;
  color: string;
  tilt: [number, number, number];
}

function OrbitingRing({ radius, speed, thickness, color, tilt }: OrbitingRingProps) {
  const ringRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.x = state.clock.elapsedTime * speed;
      ringRef.current.rotation.y = state.clock.elapsedTime * speed * 0.7;
    }
  });

  return (
    <mesh ref={ringRef} rotation={tilt}>
      <torusGeometry args={[radius, thickness, 16, 100]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.8}
        transparent
        opacity={0.4}
        roughness={0.2}
        metalness={0.8}
      />
    </mesh>
  );
}

interface FloatingIconProps {
  position: [number, number, number];
  icon: string;
  color: string;
  delay: number;
}

function FloatingIcon({ position, icon, color, delay }: FloatingIconProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const initialY = position[1];
  
  useFrame((state) => {
    if (meshRef.current) {
      const time = state.clock.elapsedTime + delay;
      meshRef.current.position.y = initialY + Math.sin(time * 0.8) * 0.3;
      meshRef.current.rotation.x = Math.sin(time * 0.3) * 0.2;
      meshRef.current.rotation.y = time * 0.5;
    }
  });

  return (
    <mesh ref={meshRef} position={position}>
      <sphereGeometry args={[0.15, 16, 16]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.6}
        roughness={0.3}
        metalness={0.7}
      />
      <Text
        position={[0, 0.25, 0]}
        fontSize={0.12}
        color={color}
        anchorX="center"
        anchorY="middle"
      >
        {icon}
      </Text>
    </mesh>
  );
}

const subjectNodes = [
  { name: "Math", progress: 85, color: "#00d4ff", angle: 0 },
  { name: "Physics", progress: 72, color: "#a855f7", angle: Math.PI / 3 },
  { name: "Chemistry", progress: 68, color: "#22c55e", angle: (2 * Math.PI) / 3 },
  { name: "Biology", progress: 90, color: "#f97316", angle: Math.PI },
  { name: "History", progress: 55, color: "#ec4899", angle: (4 * Math.PI) / 3 },
  { name: "English", progress: 78, color: "#eab308", angle: (5 * Math.PI) / 3 },
];

function SubjectNode({ name, progress, color, angle, radius }: { name: string; progress: number; color: string; angle: number; radius: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      const time = state.clock.elapsedTime;
      meshRef.current.position.x = Math.cos(angle + time * 0.15) * radius;
      meshRef.current.position.z = Math.sin(angle + time * 0.15) * radius;
      meshRef.current.position.y = Math.sin(time * 0.4 + angle) * 0.4;
      meshRef.current.rotation.x = time * 0.3;
      meshRef.current.rotation.y = time * 0.2;
    }
  });

  const scale = 0.15 + (progress / 100) * 0.2;

  return (
    <group>
      <mesh ref={meshRef} scale={scale}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          roughness={0.2}
          metalness={0.8}
          transparent
          opacity={0.9}
        />
      </mesh>
    </group>
  );
}

export default function HeroSphere() {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const { viewport } = useThree();

  const targetColor = useMemo(() => new THREE.Color("#00d4ff"), []);
  const hoverColor = useMemo(() => new THREE.Color("#a855f7"), []);
  const currentColor = useRef(new THREE.Color("#00d4ff"));

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.08;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.12;
      
      const target = hovered ? hoverColor : targetColor;
      currentColor.current.lerp(target, 0.05);
      
      const material = meshRef.current.material as THREE.MeshStandardMaterial;
      material.color.copy(currentColor.current);
      material.emissive.copy(currentColor.current);
    }
  });

  return (
    <group>
      <mesh
        ref={meshRef}
        scale={2}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <icosahedronGeometry args={[1, 4]} />
        <MeshDistortMaterial
          color="#00d4ff"
          emissive="#00d4ff"
          emissiveIntensity={0.4}
          roughness={0.1}
          metalness={0.8}
          distort={0.35}
          speed={1.8}
          wireframe
          transparent
          opacity={0.7}
        />
      </mesh>

      <mesh scale={2}>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial
          color="#00d4ff"
          emissive="#00d4ff"
          emissiveIntensity={0.2}
          roughness={0.4}
          metalness={0.6}
          transparent
          opacity={0.15}
        />
      </mesh>

      <OrbitingRing radius={3} speed={0.2} thickness={0.02} color="#00d4ff" tilt={[Math.PI / 4, 0, 0]} />
      <OrbitingRing radius={3.5} speed={0.15} thickness={0.015} color="#a855f7" tilt={[0, Math.PI / 4, Math.PI / 6]} />
      <OrbitingRing radius={4} speed={0.1} thickness={0.01} color="#22c55e" tilt={[Math.PI / 3, Math.PI / 6, 0]} />

      {subjectNodes.map((node) => (
        <SubjectNode
          key={node.name}
          name={node.name}
          progress={node.progress}
          color={node.color}
          angle={node.angle}
          radius={3.2}
        />
      ))}

      <FloatingIcon position={[-4, 2, -1]} icon="📚" color="#00d4ff" delay={0} />
      <FloatingIcon position={[4, 1.5, -2]} icon="🧠" color="#a855f7" delay={1} />
      <FloatingIcon position={[-3, -2, 1]} icon="⏱️" color="#22c55e" delay={2} />
      <FloatingIcon position={[3.5, -1.5, 0]} icon="📊" color="#f97316" delay={3} />
    </group>
  );
}
