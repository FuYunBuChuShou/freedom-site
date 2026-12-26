import React, { Component, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollStore } from '../../utils/scrollStore';
import { AuroraDome } from './AuroraDome';
import { CameraRig } from './CameraRig';
import { FallbackAurora2D } from './FallbackAurora2D';
import { StarlightField } from './StarlightField';
import { UnboundPrism } from './UnboundPrism';

export interface FreedomSceneProps {
  quality: 'high' | 'lite';
}

/** 轻量检测浏览器是否支持 WebGL，检测后立即释放测试上下文 */
function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      testCanvas.getContext('webgl2', { powerPreference: 'high-performance' }) ||
      testCanvas.getContext('webgl') ||
      testCanvas.getContext('experimental-webgl');

    if (!gl) return false;

    const loseExt = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context');
    if (loseExt) {
      loseExt.loseContext();
    }
    return true;
  } catch {
    return false;
  }
}

interface ErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    // 静默降级至 2D 极光画布，不阻断页面主体交互
    if (import.meta.env.DEV) {
      console.warn('[FreedomScene] WebGL scene error, switching to 2D aurora fallback:', error);
    }
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export const FreedomScene: React.FC<FreedomSceneProps> = ({ quality }) => {
  const [webglSupported] = useState<boolean>(() => detectWebGLSupport());
  const [contextLost, setContextLost] = useState<boolean>(false);
  const canvasDomRef = useRef<HTMLCanvasElement | null>(null);
  const cleanupListenersRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    scrollStore.quality = quality;
  }, [quality]);

  useEffect(() => {
    return () => {
      cleanupListenersRef.current?.();
      cleanupListenersRef.current = null;
      canvasDomRef.current = null;
    };
  }, []);

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.setClearColor('#040712', 1);
      gl.toneMapping = THREE.ACESFilmicToneMapping;
      gl.toneMappingExposure = 1.05;

      cleanupListenersRef.current?.();

      const domElement = gl.domElement;
      canvasDomRef.current = domElement;

      const onContextLost = (event: Event) => {
        event.preventDefault();
        setContextLost(true);
      };

      const onContextRestored = () => {
        setContextLost(false);
      };

      domElement.addEventListener('webglcontextlost', onContextLost, false);
      domElement.addEventListener('webglcontextrestored', onContextRestored, false);

      cleanupListenersRef.current = () => {
        domElement.removeEventListener('webglcontextlost', onContextLost, false);
        domElement.removeEventListener('webglcontextrestored', onContextRestored, false);
      };
    },
    []
  );

  const shouldFallback = !webglSupported || contextLost;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#040712]"
    >
      {shouldFallback ? (
        <FallbackAurora2D />
      ) : (
        <SceneErrorBoundary fallback={<FallbackAurora2D />}>
          <Canvas
            dpr={quality === 'high' ? [1, 2] : [1, 1.25]}
            gl={{
              antialias: quality === 'high',
              alpha: false,
              powerPreference: 'high-performance',
            }}
            camera={{
              position: [0, 0, 8.5],
              fov: 46,
              near: 0.1,
              far: 120,
            }}
            onCreated={handleCreated}
          >
            <color attach="background" args={['#040712']} />
            <CameraRig />
            <AuroraDome quality={quality} />
            <StarlightField quality={quality} />
            <UnboundPrism quality={quality} />
          </Canvas>
        </SceneErrorBoundary>
      )}
    </div>
  );
};

export default FreedomScene;
