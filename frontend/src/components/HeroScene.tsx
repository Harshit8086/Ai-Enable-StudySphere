import { Suspense, useMemo, memo, useState, useEffect, Component } from "react";
import { Canvas } from "@react-three/fiber";
import HeroSphere from "./HeroSphere";
import * as THREE from "three";

class ErrorBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

function checkWebGLSupport(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")));
  } catch (e) {
    return false;
  }
}

const MemoizedHeroSphere = memo(HeroSphere);

function LightBackground() {
  return (
    <mesh position={[0, 0, -10]}>
      <planeGeometry args={[50, 50]} />
      <meshBasicMaterial color="#030712" />
    </mesh>
  );
}

export default function HeroScene() {
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    setWebglSupported(checkWebGLSupport());
  }, []);

  if (!webglSupported) {
    return (
      <div 
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
        className="bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900"
      />
    );
  }

  return (
    <ErrorBoundary>
      <Canvas
        camera={{ position: [0, 0, 8], fov: 50 }}
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%" }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        dpr={[1, 1.5]}
      >
        <color attach="background" args={["#030712"]} />
        <fog attach="fog" args={["#030712", 10, 25]} />
        
        <ambientLight intensity={0.3} />
        <pointLight position={[10, 10, 10]} intensity={0.8} color="#00d4ff" />
        <pointLight position={[-10, -10, -10]} intensity={0.4} color="#a855f7" />
        
        <Suspense fallback={null}>
          <MemoizedHeroSphere />
        </Suspense>
      </Canvas>
    </ErrorBoundary>
  );
}
