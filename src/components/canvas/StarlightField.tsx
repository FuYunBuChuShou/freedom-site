import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { starfieldFragmentShader, starfieldVertexShader } from '../../shaders/starfield';
import { scrollStore, type QualityMode } from '../../utils/scrollStore';

export interface StarlightFieldProps {
  quality: QualityMode;
}

const MAX_STARS = 8000;
const LITE_STARS = 2600;

/** 确定性伪随机数，保证每次加载星空布局均衡优雅 */
function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const StarlightField: React.FC<StarlightFieldProps> = ({ quality }) => {
  const smoothed = useRef({
    progress: 0,
    velocity: 0,
    mouseX: 0,
    mouseY: 0,
    audio: 0,
    time: 0,
  });

  const { geometry, material } = useMemo(() => {
    const rand = createSeededRandom(20260418);
    const positions = new Float32Array(MAX_STARS * 3);
    const scales = new Float32Array(MAX_STARS);
    const phases = new Float32Array(MAX_STARS);
    const twinkleSpeeds = new Float32Array(MAX_STARS);
    const layers = new Float32Array(MAX_STARS);
    const colors = new Float32Array(MAX_STARS * 3);

    // 宇宙冷暖星色调色盘（对齐 tokens.css）
    const palette = [
      new THREE.Color('#eef8ff'), // 冰白恒星
      new THREE.Color('#22f5d0'), // 极光青
      new THREE.Color('#38bdf8'), // 天空冰蓝
      new THREE.Color('#a855f7'), // 星云电紫
      new THREE.Color('#fbbf24'), // 破晓暖金
      new THREE.Color('#dbeafe'), // 浅蓝银星
    ];

    for (let i = 0; i < MAX_STARS; i++) {
      // 按自然景深分布随机散落（不按索引排序，以便 setDrawRange 缩减时空间分布依然均匀）
      const tier = rand();
      let layer = 0.15;
      let scale = 0.7;

      if (tier < 0.64) {
        // 远景微尘星海
        layer = rand() * 0.34;
        scale = 0.55 + rand() * 0.72;
      } else if (tier < 0.92) {
        // 中景极光星群
        layer = 0.35 + rand() * 0.38;
        scale = 0.95 + rand() * 1.05;
      } else {
        // 近景前景星芒
        layer = 0.74 + rand() * 0.26;
        scale = 1.55 + rand() * 1.45;
      }

      // 广角视锥内优雅分布（柱面 + 径向舒展，减少中心堆砌）
      const radius = Math.pow(rand(), 0.58) * (24.0 - layer * 6.5) + 0.6;
      const angle = rand() * Math.PI * 2;
      const aspectSpread = 1.48;

      const x = Math.cos(angle) * radius * aspectSpread;
      const y = Math.sin(angle) * radius * 0.92;
      const z = (rand() - 0.5) * 56.0;

      const idx3 = i * 3;
      positions[idx3] = x;
      positions[idx3 + 1] = y;
      positions[idx3 + 2] = z;

      scales[i] = scale;
      phases[i] = rand() * Math.PI * 2;
      twinkleSpeeds[i] = 0.8 + rand() * 2.6;
      layers[i] = layer;

      // 挑色概率：以冰白/冰蓝为主，极光青与暖金/星云紫点缀
      const colorPick = rand();
      let c: THREE.Color;
      if (colorPick < 0.44) {
        c = palette[0];
      } else if (colorPick < 0.66) {
        c = palette[2];
      } else if (colorPick < 0.81) {
        c = palette[1];
      } else if (colorPick < 0.91) {
        c = palette[5];
      } else if (colorPick < 0.965) {
        c = palette[4];
      } else {
        c = palette[3];
      }

      colors[idx3] = c.r;
      colors[idx3 + 1] = c.g;
      colors[idx3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aTwinkleSpeed', new THREE.BufferAttribute(twinkleSpeeds, 1));
    geo.setAttribute('aLayer', new THREE.BufferAttribute(layers, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setDrawRange(0, MAX_STARS);

    const mat = new THREE.ShaderMaterial({
      vertexShader: starfieldVertexShader,
      fragmentShader: starfieldFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uVelocity: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uAudioEnergy: { value: 0 },
        uPixelRatio: { value: 1 },
      },
    });

    return { geometry: geo, material: mat };
  }, []);

  // 零重建动态切换粒子数（直接调整 GPU DrawRange）
  useEffect(() => {
    geometry.setDrawRange(0, quality === 'high' ? MAX_STARS : LITE_STARS);
  }, [quality, geometry]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ gl }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const s = smoothed.current;

    s.time += delta;
    s.progress = THREE.MathUtils.damp(s.progress, scrollStore.progress, 4.2, delta);
    // Lenis velocity 可能量级较大，归一化并安全夹紧
    const targetVel = THREE.MathUtils.clamp(scrollStore.velocity * 0.045, -2.6, 2.6);
    s.velocity = THREE.MathUtils.damp(s.velocity, targetVel, 5.5, delta);
    s.mouseX = THREE.MathUtils.damp(s.mouseX, scrollStore.mouseX, 3.8, delta);
    s.mouseY = THREE.MathUtils.damp(s.mouseY, scrollStore.mouseY, 3.8, delta);
    s.audio = THREE.MathUtils.damp(s.audio, scrollStore.audioEnergy, 6.2, delta);

    material.uniforms.uTime.value = s.time;
    material.uniforms.uProgress.value = s.progress;
    material.uniforms.uVelocity.value = s.velocity;
    (material.uniforms.uMouse.value as THREE.Vector2).set(s.mouseX, s.mouseY);
    material.uniforms.uAudioEnergy.value = s.audio;
    material.uniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 2);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
};

export default StarlightField;
