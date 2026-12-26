/**
 * UNBOUND · 苍穹破界 — 8000 颗 GPU 星尘粒子场着色器
 * 支持多层景深、星体冷暖色谱、星光闪烁、鼠标旋涡偏移、滚动星门加速位移与柔滑星芒光晕
 */

export const starfieldVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uVelocity;
  uniform vec2 uMouse;
  uniform float uAudioEnergy;
  uniform float uPixelRatio;

  attribute float aScale;
  attribute float aPhase;
  attribute float aTwinkleSpeed;
  attribute float aLayer;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vFlare;
  varying float vSpeedGlow;

  void main() {
    vec3 pos = position;

    // 1. 轻柔宇宙漂移 + 轨道微旋
    float driftAngle = uTime * (0.012 + aLayer * 0.016) + aPhase * 0.15;
    float c = cos(driftAngle);
    float s = sin(driftAngle);
    vec2 rotatedXY = mat2(c, -s, s, c) * pos.xy;
    pos.xy = mix(pos.xy, rotatedXY, 0.35 + aLayer * 0.25);

    // 微弱三维浮动呼吸
    pos.x += sin(uTime * 0.24 + aPhase) * (0.14 + aLayer * 0.22);
    pos.y += cos(uTime * 0.19 + aPhase * 1.37) * (0.12 + aLayer * 0.18);

    // 2. 滚动驱动的深空纵深巡航 + 星门速度感（无缝循环回卷）
    float depthSpan = 56.0;
    float travel = uProgress * 18.0 + uVelocity * (0.9 + aLayer * 1.45);
    float zShifted = mod(pos.z + 28.0 + travel, depthSpan) - 28.0;
    pos.z = zShifted;

    // 3. 鼠标柔和旋涡与景深视差偏移
    vec2 mouseWorld = uMouse * vec2(12.5, 7.5);
    vec2 toStar = pos.xy - mouseWorld;
    float mouseDist = length(toStar);
    float swirlInfluence = exp(-mouseDist * 0.16) * (0.45 + aLayer * 0.9);

    // 切线旋涡 + 温和景深平移
    vec2 tangent = vec2(-toStar.y, toStar.x) / (mouseDist + 1.25);
    pos.xy += tangent * swirlInfluence * 0.72;
    pos.xy += uMouse * (0.42 + aLayer * 1.15);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(-mvPosition.z, 1.2);

    // 4. 星光呼吸闪烁 + 音频能量脉冲
    float twinkle = 0.56 + 0.44 * sin(uTime * aTwinkleSpeed + aPhase);
    twinkle = mix(twinkle, 1.0, uAudioEnergy * 0.35);

    float speedAbs = clamp(abs(uVelocity), 0.0, 2.5);
    float audioScale = 1.0 + uAudioEnergy * (0.28 + aLayer * 0.22);

    float pointSize = aScale * (118.0 / dist) * uPixelRatio * audioScale * (1.0 + speedAbs * 0.16);
    gl_PointSize = clamp(pointSize, 1.1, 34.0);

    // 随滚动进度将远星色温略微向当前章节极光基调靠拢
    vec3 chapterTint = mix(
      vec3(0.75, 0.97, 1.0),
      mix(vec3(0.84, 0.72, 1.0), vec3(1.0, 0.89, 0.65), smoothstep(0.68, 0.96, uProgress)),
      smoothstep(0.42, 0.76, uProgress)
    );
    vColor = mix(aColor, aColor * chapterTint * 1.12, 0.38);

    // 远近裁剪淡入淡出，彻底杜绝回卷突兀闪现
    float nearFade = smoothstep(1.2, 4.8, dist);
    float farFade = smoothstep(46.0, 14.0, dist);
    vAlpha = nearFade * farFade * twinkle * (0.58 + aLayer * 0.42);

    // 近景大星开启微弱星芒十字辉光
    vFlare = smoothstep(0.65, 1.0, aLayer) * smoothstep(1.3, 2.3, aScale);
    vSpeedGlow = speedAbs * 0.4;

    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const starfieldFragmentShader = /* glsl */ `
  precision highp float;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vFlare;
  varying float vSpeedGlow;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);

    // 严格丢弃圆外像素，零方块硬边
    if (d > 0.5) discard;

    // 中心炽白核 + 柔滑指数光晕
    float core = exp(-d * d * 42.0);
    float halo = exp(-d * 6.2) * 0.62;
    float edgeMask = smoothstep(0.5, 0.22, d);

    // 亮星细腻四向十字星芒
    float crossX = exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 6.5);
    float crossY = exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 6.5);
    float flare = (crossX + crossY) * 0.34 * vFlare;

    float intensity = (core * 1.2 + halo + flare) * edgeMask;

    // 中心略偏冰白，外晕保留星体本色
    vec3 finalColor = mix(vColor, vec3(0.97, 0.99, 1.0), core * 0.65);
    finalColor *= (1.0 + vSpeedGlow * 0.35);

    float alpha = clamp(intensity * vAlpha, 0.0, 1.0);
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;
