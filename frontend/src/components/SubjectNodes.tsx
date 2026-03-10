import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";

interface Subject {
  name: string;
  completion: number;
  color: string;
}

const subjects: Subject[] = [
  { name: "Math", completion: 85, color: "#00d4ff" },
  { name: "Physics", completion: 72, color: "#a855f7" },
  { name: "Chemistry", completion: 68, color: "#22c55e" },
  { name: "Biology", completion: 90, color: "#f97316" },
  { name: "History", completion: 55, color: "#ec4899" },
  { name: "English", completion: 78, color: "#eab308" },
];

function SubjectNode({ subject, index }: { subject: Subject; index: number }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const angle = (index / subjects.length) * Math.PI * 2;
  const radius = 2.5;
  const baseY = 0;

  useFrame((state) => {
    if (meshRef.current) {
      const time = state.clock.elapsedTime;
      const orbitSpeed = 0.3;
      meshRef.current.position.x = Math.cos(angle + time * orbitSpeed) * radius;
      meshRef.current.position.z = Math.sin(angle + time * orbitSpeed) * radius;
      meshRef.current.position.y = baseY + Math.sin(time * 0.5 + index) * 0.3;
      meshRef.current.rotation.x = time * 0.3;
      meshRef.current.rotation.y = time * 0.2;
    }
  });

  const scale = 0.3 + (subject.completion / 100) * 0.3;

  return (
    <group>
      <mesh ref={meshRef} scale={scale}>
        <sphereGeometry args={[1, 32, 32]} />
        <meshStandardMaterial
          color={subject.color}
          emissive={subject.color}
          emissiveIntensity={0.5}
          roughness={0.2}
          metalness={0.8}
          transparent
          opacity={0.9}
        />
      </mesh>
      <Text
        position={[
          Math.cos(angle) * radius,
          baseY + Math.sin(0 + index) * 0.3 - 0.8,
          Math.sin(angle) * radius,
        ]}
        fontSize={0.25}
        color={subject.color}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="#000000"
      >
        {subject.name}
      </Text>
    </group>
  );
}

export default function SubjectNodes() {
  return (
    <group>
      {subjects.map((subject, index) => (
        <SubjectNode key={subject.name} subject={subject} index={index} />
      ))}
    </group>
  );
}
