import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollStore } from '../../utils/scrollStore';

/**
 * 零 React 重渲染电影级镜头控制器
 * 在 useFrame 中平滑融合滚动进度航线、鼠标柔和视差与无重力悬浮呼吸感
 */
export const CameraRig: React.FC = () => {
  const targetPos = useRef(new THREE.Vector3(0, 0, 8.5));
  const targetLook = useRef(new THREE.Vector3(0.12, 0, 0));
  const currentLook = useRef(new THREE.Vector3(0.12, 0, 0));
  const elapsed = useRef(0);

  useFrame(({ camera }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    elapsed.current += delta;

    const p = THREE.MathUtils.clamp(scrollStore.progress, 0, 1);
    const mx = scrollStore.mouseX;
    const my = scrollStore.mouseY;
    const audio = scrollStore.audioEnergy;

    // 四幕流畅分镜关键段权重
    const s1 = THREE.MathUtils.smoothstep(p, 0.08, 0.34); // Hero -> Manifesto
    const s2 = THREE.MathUtils.smoothstep(p, 0.36, 0.68); // Manifesto -> Works
    const s3 = THREE.MathUtils.smoothstep(p, 0.70, 0.98); // Works -> Playground/Contact

    // 相机基础轨道位置
    let baseX = THREE.MathUtils.lerp(0.0, -0.38, s1);
    baseX = THREE.MathUtils.lerp(baseX, 0.42, s2);
    baseX = THREE.MathUtils.lerp(baseX, 0.0, s3);

    let baseY = THREE.MathUtils.lerp(0.0, -0.28, s1);
    baseY = THREE.MathUtils.lerp(baseY, -0.52, s2);
    baseY = THREE.MathUtils.lerp(baseY, 0.24, s3);

    let baseZ = THREE.MathUtils.lerp(8.5, 7.65, s1);
    baseZ = THREE.MathUtils.lerp(baseZ, 6.85, s2);
    baseZ = THREE.MathUtils.lerp(baseZ, 8.15, s3);

    // 微妙宇宙悬浮呼吸摇曳
    const t = elapsed.current;
    const swayX = Math.sin(t * 0.26) * 0.09;
    const swayY = Math.cos(t * 0.21) * 0.06;
    const audioZoom = -audio * 0.18;

    targetPos.current.set(
      baseX + mx * 0.56 + swayX,
      baseY + my * 0.36 + swayY,
      baseZ + audioZoom
    );

    // 相机注视焦点平滑演进（末段微微仰望破晓极光苍穹）
    let lookX = THREE.MathUtils.lerp(0.14, -0.08, s1);
    lookX = THREE.MathUtils.lerp(lookX, 0.06, s2);
    lookX = THREE.MathUtils.lerp(lookX, 0.0, s3);

    let lookY = THREE.MathUtils.lerp(0.0, -0.06, s1);
    lookY = THREE.MathUtils.lerp(lookY, -0.14, s2);
    lookY = THREE.MathUtils.lerp(lookY, 0.48, s3);

    targetLook.current.set(lookX + mx * 0.28, lookY + my * 0.2, 0);

    // 帧率无关指数阻尼
    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.current.x, 3.8, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.current.y, 3.8, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.current.z, 3.8, delta);

    currentLook.current.x = THREE.MathUtils.damp(currentLook.current.x, targetLook.current.x, 4.2, delta);
    currentLook.current.y = THREE.MathUtils.damp(currentLook.current.y, targetLook.current.y, 4.2, delta);
    currentLook.current.z = THREE.MathUtils.damp(currentLook.current.z, targetLook.current.z, 4.2, delta);

    camera.lookAt(currentLook.current);
  });

  return null;
};

export default CameraRig;
