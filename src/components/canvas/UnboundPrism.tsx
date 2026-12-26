import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  prismCoreFragmentShader,
  prismCoreVertexShader,
  prismInnerFragmentShader,
  prismInnerVertexShader,
  shardFragmentShader,
  shardVertexShader,
  wingRibbonFragmentShader,
  wingRibbonVertexShader,
} from '../../shaders/prism';
import { scrollStore, type QualityMode } from '../../utils/scrollStore';

export interface UnboundPrismProps {
  quality: QualityMode;
}

const SHARD_COUNT = 22;

interface ShardOrbitData {
  radius: number;
  speed: number;
  angleOffset: number;
  inclination: number;
  yAmp: number;
  scale: number;
  spinX: number;
  spinY: number;
  escapeDir: THREE.Vector3;
}

/** 内存生成径向极光柔光 Halo 贴图（零外部资源，模拟高级电影 Bloom） */
function createHaloCanvasTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(235, 255, 252, 0.85)');
    grad.addColorStop(0.16, 'rgba(34, 245, 208, 0.42)');
    grad.addColorStop(0.38, 'rgba(56, 189, 248, 0.18)');
    grad.addColorStop(0.66, 'rgba(168, 85, 247, 0.06)');
    grad.addColorStop(1.0, 'rgba(4, 7, 18, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/** 构造优雅舒展的「破界羽翼」半开放 3D 弧线 */
function createWingCurve(
  radiusX: number,
  radiusY: number,
  zLift: number,
  startAngle: number,
  arcSpan: number,
  twist: number
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const theta = startAngle + u * arcSpan;
    // 中段微微舒展，末端如羽梢轻扬
    const flare = 1.0 + Math.sin(u * Math.PI) * 0.16;
    const x = Math.cos(theta) * radiusX * flare;
    const y = Math.sin(theta) * radiusY * flare + Math.sin(u * Math.PI * 2.0) * 0.18;
    const z = Math.sin(u * Math.PI) * zLift + Math.cos(theta * 1.5 + twist) * 0.34;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.CatmullRomCurve3(pts);
}

export const UnboundPrism: React.FC<UnboundPrismProps> = ({ quality }) => {
  const rootRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const wingsRef = useRef<THREE.Group>(null);
  const ribbonRefs = useRef<(THREE.Mesh | null)[]>([]);
  const shardsRef = useRef<THREE.InstancedMesh>(null);
  const haloOuterRef = useRef<THREE.Sprite>(null);
  const haloInnerRef = useRef<THREE.Sprite>(null);

  const size = useThree((state) => state.size);
  const viewport = useThree((state) => state.viewport);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const smoothed = useRef({
    initialized: false,
    progress: 0,
    mouseX: 0,
    mouseY: 0,
    audio: 0,
    time: 0,
    posX: 2.82,
    posY: 0.08,
    scale: 1,
    responsiveOpacity: 1,
  });

  // 1. 中心流体棱镜核 + 内部晶格
  const coreResources = useMemo(() => {
    const coreGeo = new THREE.IcosahedronGeometry(1.16, 4);
    const coreMat = new THREE.ShaderMaterial({
      vertexShader: prismCoreVertexShader,
      fragmentShader: prismCoreFragmentShader,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uAudioEnergy: { value: 0 },
        uUnfold: { value: 0 },
        uOpacity: { value: 1 },
      },
    });

    const innerGeo = new THREE.IcosahedronGeometry(0.62, 1);
    const innerMat = new THREE.ShaderMaterial({
      vertexShader: prismInnerVertexShader,
      fragmentShader: prismInnerFragmentShader,
      wireframe: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAudioEnergy: { value: 0 },
        uOpacity: { value: 1 },
      },
    });

    return { coreGeo, coreMat, innerGeo, innerMat };
  }, []);

  // 2. 外围 3 条流光羽翼轨道丝带（三段式极光色彩过渡 + 更饱满优雅的层次感）
  const ribbonResources = useMemo(() => {
    const configs = [
      {
        curve: createWingCurve(2.12, 1.52, 0.76, -Math.PI * 0.62, Math.PI * 1.46, 0.0),
        radius: 0.044,
        colorA: new THREE.Color('#22f5d0'),
        colorMid: new THREE.Color('#38bdf8'),
        colorB: new THREE.Color('#c4f8ff'),
        phase: 0.0,
        baseRot: new THREE.Euler(0.32, -0.26, 0.22),
      },
      {
        curve: createWingCurve(2.34, 1.36, -0.72, Math.PI * 0.24, Math.PI * 1.38, 1.8),
        radius: 0.036,
        colorA: new THREE.Color('#38bdf8'),
        colorMid: new THREE.Color('#a855f7'),
        colorB: new THREE.Color('#22f5d0'),
        phase: 2.15,
        baseRot: new THREE.Euler(-0.48, 0.38, -0.34),
      },
      {
        curve: createWingCurve(1.88, 1.72, 0.58, Math.PI * 0.76, Math.PI * 1.32, 3.6),
        radius: 0.031,
        colorA: new THREE.Color('#a855f7'),
        colorMid: new THREE.Color('#fbbf24'),
        colorB: new THREE.Color('#38bdf8'),
        phase: 4.2,
        baseRot: new THREE.Euler(0.64, 0.44, -0.18),
      },
    ];

    return configs.map((cfg) => {
      const geo = new THREE.TubeGeometry(cfg.curve, 104, cfg.radius, 12, false);
      const mat = new THREE.ShaderMaterial({
        vertexShader: wingRibbonVertexShader,
        fragmentShader: wingRibbonFragmentShader,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uAudioEnergy: { value: 0 },
          uOpacity: { value: 1 },
          uPhase: { value: cfg.phase },
          uRadius: { value: cfg.radius },
          uColorA: { value: cfg.colorA },
          uColorMid: { value: cfg.colorMid },
          uColorB: { value: cfg.colorB },
        },
      });
      return { geo, mat, baseRot: cfg.baseRot };
    });
  }, []);

  // 3. 22 颗悬浮环绕小星晶（InstancedMesh，单次 Draw Call）
  const shardResources = useMemo(() => {
    const geo = new THREE.OctahedronGeometry(1, 0);
    const colorsArray = new Float32Array(SHARD_COUNT * 3);
    const orbits: ShardOrbitData[] = [];

    const shardPalette = [
      new THREE.Color('#22f5d0'),
      new THREE.Color('#38bdf8'),
      new THREE.Color('#e2f7ff'),
      new THREE.Color('#a855f7'),
      new THREE.Color('#fbbf24'),
    ];

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < SHARD_COUNT; i++) {
      const ratio = i / SHARD_COUNT;
      const angle = i * goldenAngle * 2.1;
      const radius = 1.72 + (i % 5) * 0.27 + Math.sin(i * 1.7) * 0.14;
      const inclination = (ratio - 0.5) * 1.45;
      const yAmp = 0.45 + (i % 4) * 0.24;
      const speed = (0.22 + (i % 6) * 0.055) * (i % 2 === 0 ? 1 : -1);
      const scale = 0.042 + ((i * 7) % 10) * 0.0085;

      const escapeDir = new THREE.Vector3(
        Math.cos(angle),
        Math.sin(inclination) * 0.9 + 0.25,
        Math.sin(angle)
      ).normalize();

      orbits.push({
        radius,
        speed,
        angleOffset: angle,
        inclination,
        yAmp,
        scale,
        spinX: 0.6 + (i % 5) * 0.32,
        spinY: 0.8 + (i % 4) * 0.28,
        escapeDir,
      });

      const col = shardPalette[i % shardPalette.length];
      colorsArray[i * 3] = col.r;
      colorsArray[i * 3 + 1] = col.g;
      colorsArray[i * 3 + 2] = col.b;
    }

    geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(colorsArray, 3));

    const mat = new THREE.ShaderMaterial({
      vertexShader: shardVertexShader,
      fragmentShader: shardFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uAudioEnergy: { value: 0 },
        uOpacity: { value: 1 },
      },
    });

    return { geo, mat, orbits };
  }, []);

  // 4. 电影级柔光 Halo Sprite（Canvas 径向贴图）
  const haloResources = useMemo(() => {
    const texture = createHaloCanvasTexture();
    const outerMat = new THREE.SpriteMaterial({
      map: texture,
      color: new THREE.Color('#6ee7f9'),
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const innerMat = new THREE.SpriteMaterial({
      map: texture,
      color: new THREE.Color('#22f5d0'),
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { texture, outerMat, innerMat };
  }, []);

  // 卸载时彻底释放全部 GPU 资源
  useEffect(() => {
    return () => {
      coreResources.coreGeo.dispose();
      coreResources.coreMat.dispose();
      coreResources.innerGeo.dispose();
      coreResources.innerMat.dispose();

      ribbonResources.forEach((r) => {
        r.geo.dispose();
        r.mat.dispose();
      });

      shardResources.geo.dispose();
      shardResources.mat.dispose();

      haloResources.texture.dispose();
      haloResources.outerMat.dispose();
      haloResources.innerMat.dispose();
    };
  }, [coreResources, ribbonResources, shardResources, haloResources]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const s = smoothed.current;

    s.time += delta;
    s.progress = THREE.MathUtils.damp(s.progress, scrollStore.progress, 5.0, delta);
    s.mouseX = THREE.MathUtils.damp(s.mouseX, scrollStore.mouseX, 4.2, delta);
    s.mouseY = THREE.MathUtils.damp(s.mouseY, scrollStore.mouseY, 4.2, delta);
    s.audio = THREE.MathUtils.damp(s.audio, scrollStore.audioEnergy, 7.0, delta);

    const isMobile = size.width < 768;
    const isTablet = size.width >= 768 && size.width < 1024;

    // 更干脆的滚动退场节奏：Hero 滑入 Manifesto 前即展翅腾空淡出，彻底不遮挡后续文案
    const unfoldEnd = isMobile ? 0.2 : 0.26;
    const fadeStart = isMobile ? 0.02 : 0.04;
    const fadeEnd = isMobile ? 0.21 : 0.27;
    const unfold = THREE.MathUtils.smoothstep(s.progress, 0.0, unfoldEnd);
    const fade = 1.0 - THREE.MathUtils.smoothstep(s.progress, fadeStart, fadeEnd);

    if (rootRef.current) {
      rootRef.current.visible = fade > 0.004;
    }
    if (fade <= 0.004) return;

    // 响应式精准构图：
    // - 桌面端（1440px）稳落右侧 x ≈ 2.84，与左侧巨幅 UNBOUND FREEDOM 标题保持充裕视觉留白且右翼不裁边
    // - 移动端（< 768px）优雅悬浮在右上苍穹区域、缩小并柔和淡化，保证 Hero 正文锐利通透无遮挡
    const targetX = isMobile
      ? Math.min(viewport.width * 0.27, 0.92)
      : isTablet
      ? Math.min(viewport.width * 0.24, 2.05)
      : Math.min(viewport.width * 0.255, 2.86);
    const targetY = isMobile ? Math.min(viewport.height * 0.27, 1.96) : 0.08;
    const targetScale = isMobile ? 0.56 : isTablet ? 0.82 : 0.98;
    const targetRespOpacity = isMobile ? 0.58 : 1.0;

    if (!s.initialized) {
      s.posX = targetX;
      s.posY = targetY;
      s.scale = targetScale;
      s.responsiveOpacity = targetRespOpacity;
      s.initialized = true;
    } else {
      s.posX = THREE.MathUtils.damp(s.posX, targetX, 6.0, delta);
      s.posY = THREE.MathUtils.damp(s.posY, targetY, 6.0, delta);
      s.scale = THREE.MathUtils.damp(s.scale, targetScale, 6.0, delta);
      s.responsiveOpacity = THREE.MathUtils.damp(s.responsiveOpacity, targetRespOpacity, 6.0, delta);
    }

    const finalOpacity = fade * s.responsiveOpacity;
    const t = s.time;

    // 主雕塑群位置、呼吸悬浮与鼠标阻尼倾角
    if (rootRef.current) {
      const floatY = Math.sin(t * 0.85) * 0.12;
      const floatX = Math.cos(t * 0.55) * 0.05;

      rootRef.current.position.set(
        s.posX + floatX + s.mouseX * 0.24,
        s.posY + floatY + s.mouseY * 0.18 + unfold * 2.35,
        -unfold * 2.8
      );

      // 鼠标柔和倾斜 + 滚动展翅自旋
      const targetRotY = s.mouseX * 0.42 + unfold * 1.35 + Math.sin(t * 0.28) * 0.12;
      const targetRotX = -s.mouseY * 0.28 - unfold * 0.45 + Math.cos(t * 0.24) * 0.06;
      rootRef.current.rotation.y = THREE.MathUtils.damp(rootRef.current.rotation.y, targetRotY, 4.5, delta);
      rootRef.current.rotation.x = THREE.MathUtils.damp(rootRef.current.rotation.x, targetRotX, 4.5, delta);

      const pulseScale = s.scale * (1.0 + s.audio * 0.055 + unfold * 0.14);
      rootRef.current.scale.setScalar(pulseScale);
    }

    // 1. 中心流体棱镜核 & 内部晶格
    coreResources.coreMat.uniforms.uTime.value = t;
    coreResources.coreMat.uniforms.uProgress.value = s.progress;
    coreResources.coreMat.uniforms.uAudioEnergy.value = s.audio;
    coreResources.coreMat.uniforms.uUnfold.value = unfold;
    coreResources.coreMat.uniforms.uOpacity.value = finalOpacity;

    coreResources.innerMat.uniforms.uTime.value = t;
    coreResources.innerMat.uniforms.uAudioEnergy.value = s.audio;
    coreResources.innerMat.uniforms.uOpacity.value = finalOpacity;

    if (coreRef.current) {
      coreRef.current.rotation.y = t * 0.22 + unfold * 0.9;
      coreRef.current.rotation.z = Math.sin(t * 0.35) * 0.16;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y = -t * 0.38;
      innerRef.current.rotation.x = t * 0.26;
      const innerPulse = 1.0 + Math.sin(t * 1.8) * 0.04 + s.audio * 0.12;
      innerRef.current.scale.setScalar(innerPulse);
    }

    // 2. 外围 3 条流光羽翼轨道丝带
    if (wingsRef.current) {
      wingsRef.current.rotation.y = t * 0.14 + unfold * 0.65;
    }

    ribbonResources.forEach((r, idx) => {
      r.mat.uniforms.uTime.value = t;
      r.mat.uniforms.uAudioEnergy.value = s.audio;
      r.mat.uniforms.uOpacity.value = finalOpacity;

      const mesh = ribbonRefs.current[idx];
      if (mesh) {
        const dir = idx % 2 === 0 ? 1 : -1;
        mesh.rotation.set(
          r.baseRot.x + Math.sin(t * 0.42 + idx * 1.8) * 0.12 + unfold * 0.38 * dir,
          r.baseRot.y + t * (0.16 + idx * 0.045) * dir,
          r.baseRot.z + Math.cos(t * 0.35 + idx) * 0.08 + unfold * 0.28
        );
        const wingExpand = 1.0 + unfold * (0.36 + idx * 0.12) + s.audio * 0.06;
        mesh.scale.setScalar(wingExpand);
      }
    });

    // 3. 22 颗悬浮环绕星晶（零对象分配更新矩阵）
    shardResources.mat.uniforms.uAudioEnergy.value = s.audio;
    shardResources.mat.uniforms.uOpacity.value = finalOpacity;

    if (shardsRef.current) {
      const visibleShards = quality === 'high' ? SHARD_COUNT : 16;
      shardsRef.current.count = visibleShards;

      for (let i = 0; i < visibleShards; i++) {
        const orb = shardResources.orbits[i];
        const a = orb.angleOffset + t * orb.speed * (1.0 + s.audio * 0.35);
        const r = orb.radius * (1.0 + unfold * 0.55 + s.audio * 0.07);

        const bx = Math.cos(a) * r;
        const bz = Math.sin(a) * r;
        const by = Math.sin(a * 1.5 + orb.inclination) * orb.yAmp;

        // 随滚动展开轻盈飞散
        const escapeDist = unfold * 1.85;
        dummy.position.set(
          bx + orb.escapeDir.x * escapeDist,
          by + orb.escapeDir.y * escapeDist,
          bz + orb.escapeDir.z * escapeDist
        );
        dummy.rotation.set(t * orb.spinX + i, t * orb.spinY, a * 0.5);

        const crystalPulse = orb.scale * (1.0 + 0.22 * Math.sin(t * 2.1 + i) + s.audio * 0.35);
        // 轻微拉长成优雅菱形星晶
        dummy.scale.set(crystalPulse * 0.72, crystalPulse * 1.42, crystalPulse * 0.72);
        dummy.updateMatrix();
        shardsRef.current.setMatrixAt(i, dummy.matrix);
      }
      shardsRef.current.instanceMatrix.needsUpdate = true;
    }

    // 4. 电影级核心柔光 Halo Sprite 呼吸
    const haloBreath = 1.0 + Math.sin(t * 1.15) * 0.06 + s.audio * 0.22;
    if (haloOuterRef.current) {
      haloOuterRef.current.scale.setScalar((5.6 + unfold * 1.4) * haloBreath);
      haloResources.outerMat.opacity = (0.44 + s.audio * 0.16) * finalOpacity;
    }
    if (haloInnerRef.current) {
      haloInnerRef.current.scale.setScalar((2.95 + unfold * 0.6) * haloBreath);
      haloResources.innerMat.opacity = (0.34 + s.audio * 0.18) * finalOpacity;
    }
  });

  return (
    <group ref={rootRef}>
      {/* 背景柔光电影级 Halo 光晕 */}
      <sprite ref={haloOuterRef} material={haloResources.outerMat} position={[0, 0, -0.9]} />
      <sprite ref={haloInnerRef} material={haloResources.innerMat} position={[0, 0, -0.35]} />

      {/* 内部发光晶格核心 */}
      <mesh
        ref={innerRef}
        geometry={coreResources.innerGeo}
        material={coreResources.innerMat}
      />

      {/* 中心程序化色散流体棱镜核 */}
      <mesh
        ref={coreRef}
        geometry={coreResources.coreGeo}
        material={coreResources.coreMat}
      />

      {/* 外围 3 条流光羽翼轨道丝带 */}
      <group ref={wingsRef}>
        {ribbonResources.map((r, idx) => (
          <mesh
            key={idx}
            ref={(el) => {
              ribbonRefs.current[idx] = el;
            }}
            geometry={r.geo}
            material={r.mat}
          />
        ))}
      </group>

      {/* 环绕悬浮微星晶群 */}
      <instancedMesh
        ref={shardsRef}
        args={[shardResources.geo, shardResources.mat, SHARD_COUNT]}
        frustumCulled={false}
      />
    </group>
  );
};

export default UnboundPrism;
