import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { auroraFragmentShader, auroraVertexShader } from '../../shaders/aurora';
import { scrollStore, type QualityMode } from '../../utils/scrollStore';

export interface AuroraDomeProps {
  quality: QualityMode;
}

export const AuroraDome: React.FC<AuroraDomeProps> = ({ quality }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const smoothed = useRef({
    progress: 0,
    mouseX: 0,
    mouseY: 0,
    audio: 0,
    time: 0,
  });

  const { geometry, material } = useMemo(() => {
    const geo = new THREE.SphereGeometry(64, 64, 48);
    const mat = new THREE.ShaderMaterial({
      vertexShader: auroraVertexShader,
      fragmentShader: auroraFragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uAudioEnergy: { value: 0 },
        uQuality: { value: 1.0 },
      },
    });
    return { geometry: geo, material: mat };
  }, []);

  useEffect(() => {
    material.uniforms.uQuality.value = quality === 'high' ? 1.0 : 0.0;
  }, [quality, material]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const s = smoothed.current;

    s.time += delta;
    s.progress = THREE.MathUtils.damp(s.progress, scrollStore.progress, 4.5, delta);
    s.mouseX = THREE.MathUtils.damp(s.mouseX, scrollStore.mouseX, 3.6, delta);
    s.mouseY = THREE.MathUtils.damp(s.mouseY, scrollStore.mouseY, 3.6, delta);
    s.audio = THREE.MathUtils.damp(s.audio, scrollStore.audioEnergy, 6.5, delta);

    material.uniforms.uTime.value = s.time;
    material.uniforms.uProgress.value = s.progress;
    (material.uniforms.uMouse.value as THREE.Vector2).set(s.mouseX, s.mouseY);
    material.uniforms.uAudioEnergy.value = s.audio;

    // 穹顶跟随相机中心，确保任意镜头位移下天穹永远包裹视野无边界穿帮
    if (meshRef.current) {
      meshRef.current.position.copy(camera.position);
    }
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      renderOrder={-10}
      frustumCulled={false}
    />
  );
};

export default AuroraDome;
