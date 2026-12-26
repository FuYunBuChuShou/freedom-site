/**
 * UNBOUND · 苍穹破界 — 极光穹顶自定义 GLSL 着色器
 * 包含深邃星云夜空、三层丝绸垂坠极光帘幕、滚动四幕色温交响、鼠标视差、音频律动与防色带抖动
 */

export const auroraVertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const auroraFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uProgress;
  uniform vec2 uMouse;
  uniform float uAudioEnergy;
  uniform float uQuality;

  varying vec3 vWorldDir;
  varying vec2 vUv;

  // ---------------------------------------------------------
  // 高质量哈希与 2D/3D 噪声工具（零纹理依赖）
  // ---------------------------------------------------------
  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // 3D Simplex Noise（平滑无晶格接缝）
  vec4 permute(vec4 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }
  vec4 taylorInvSqrt(vec4 r) {
    return 1.79284291400159 - 0.85373472095314 * r;
  }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;

    i = mod(i, 289.0);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));

    float n_ = 1.0 / 7.0;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  const mat2 ROT = mat2(0.80, -0.60, 0.60, 0.80);

  float fbm2(vec2 p) {
    float sum = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 4; i++) {
      sum += amp * vnoise(p);
      p = ROT * p * 2.04 + vec2(17.1, 31.7);
      amp *= 0.5;
    }
    return sum;
  }

  float fbm2Lite(vec2 p) {
    float sum = 0.0;
    float amp = 0.55;
    for (int i = 0; i < 3; i++) {
      sum += amp * vnoise(p);
      p = ROT * p * 2.05 + vec2(11.3, 23.9);
      amp *= 0.5;
    }
    return sum;
  }

  // ---------------------------------------------------------
  // 丝绸极光帘幕采样（下缘锐利发光，向上垂坠丝线抽丝消散）
  // ---------------------------------------------------------
  float auroraCurtain(vec2 p, float t, float freq, float heightOffset, float raySharpness, bool highQuality) {
    // 域扭曲制造丝绸褶皱
    vec2 warp = vec2(
      fbm2Lite(vec2(p.x * 0.42 + t * 0.14, p.y * 0.35 - t * 0.05)),
      fbm2Lite(vec2(p.x * 0.38 - t * 0.11 + 5.2, p.y * 0.32 + t * 0.06))
    );

    float wave = sin(p.x * freq + t * 0.42 + warp.x * 3.1) * 0.16
               + sin(p.x * freq * 1.9 - t * 0.27 + warp.y * 2.4) * 0.085
               + (warp.x - 0.5) * 0.24;

    float d = p.y - (heightOffset + wave);

    // 极光非对称垂直剖面：底部锋利明亮，顶部向上柔和拖曳
    float lowerEdge = smoothstep(-0.095, 0.028, d);
    float upperTail = exp(-max(d, 0.0) * 3.35) * smoothstep(0.68, -0.02, d);
    float ribbonMask = lowerEdge * upperTail;

    // 精细垂坠光柱纹理（vertical curtain rays）
    vec2 rayUv = vec2(p.x * 4.6 + warp.x * 2.35 + t * 0.18, d * 1.35 - t * 0.12);
    float rays = highQuality ? fbm2(rayUv) : fbm2Lite(rayUv);
    float fineRays = vnoise(vec2(p.x * 13.5 + warp.y * 3.8 - t * 0.32, d * 0.9));
    float rayPattern = mix(rays, rays * fineRays * 1.55, 0.48);
    rayPattern = pow(max(clamp(rayPattern, 0.0, 1.0), 0.0001), raySharpness);

    // 沿水平方向自然呼吸起伏，避免单调一条贯通全屏
    float horizontalBreath = 0.45 + 0.55 * smoothstep(0.15, 0.85, vnoise(vec2(p.x * 0.85 - t * 0.09, heightOffset * 4.0)));

    // 底部微亮发光前沿
    float brightHem = exp(-abs(d - 0.02) * 18.0) * (0.45 + 0.55 * rays);

    return (ribbonMask * (0.35 + 1.35 * rayPattern) + brightHem * 0.42) * horizontalBreath;
  }

  // ---------------------------------------------------------
  // 远景深空微星层（稳定不闪烁像素噪点）
  // ---------------------------------------------------------
  vec3 backgroundStarLayer(vec3 dir, float t) {
    vec3 p = dir * 135.0;
    vec3 cell = floor(p);
    vec3 local = fract(p) - 0.5;
    float rnd = hash13(cell);
    float mask = smoothstep(0.985, 0.999, rnd);

    vec3 offset = (vec3(
      hash13(cell + 13.7),
      hash13(cell + 47.2),
      hash13(cell + 89.5)
    ) - 0.5) * 0.62;

    float dist = length(local - offset);
    float core = smoothstep(0.16, 0.0, dist);
    float twinkle = 0.65 + 0.35 * sin(t * (1.2 + rnd * 2.8) + rnd * 62.83);

    vec3 starTint = mix(
      vec3(0.74, 0.92, 1.0),
      mix(vec3(0.14, 0.96, 0.82), vec3(1.0, 0.86, 0.58), fract(rnd * 19.3)),
      step(0.58, fract(rnd * 7.1))
    );

    return starTint * core * mask * twinkle * 0.72;
  }

  void main() {
    bool highQ = uQuality > 0.5;
    float t = uTime * (1.0 + uAudioEnergy * 0.28);

    // 视方向与柔和鼠标视差偏转
    vec3 dir = normalize(vWorldDir);
    vec3 parallaxDir = normalize(dir + vec3(uMouse.x * 0.09, uMouse.y * 0.065, 0.0));

    // 球面展开坐标（重点聚焦视野前方，消除极点扭曲）
    float az = atan(parallaxDir.x, -parallaxDir.z);
    float elev = asin(clamp(parallaxDir.y, -1.0, 1.0));
    vec2 skyUv = vec2(az * 1.45, elev * 1.25);

    // -------------------------------------------------------
    // 四幕色温交响（随 scrollStore.progress 0..1 无缝演化）
    // -------------------------------------------------------
    float p = clamp(uProgress, 0.0, 1.0);
    float w1 = smoothstep(0.16, 0.38, p); // Hero -> Manifesto
    float w2 = smoothstep(0.46, 0.70, p); // Manifesto -> Works
    float w3 = smoothstep(0.76, 0.97, p); // Works -> Playground/Contact

    // 1) 夜空基底（深邃且有微妙空间渐变）
    vec3 voidHero       = vec3(0.015, 0.027, 0.071); // #040712
    vec3 voidManifesto  = vec3(0.014, 0.036, 0.078);
    vec3 voidWorks      = vec3(0.028, 0.018, 0.078);
    vec3 voidDawn       = vec3(0.032, 0.026, 0.072);

    vec3 bgVoid = mix(voidHero, voidManifesto, w1);
    bgVoid = mix(bgVoid, voidWorks, w2);
    bgVoid = mix(bgVoid, voidDawn, w3);

    vec3 horizonHero      = vec3(0.032, 0.095, 0.175);
    vec3 horizonManifesto = vec3(0.028, 0.125, 0.185);
    vec3 horizonWorks     = vec3(0.095, 0.042, 0.195);
    vec3 horizonDawn      = vec3(0.165, 0.095, 0.145);

    vec3 bgHorizon = mix(horizonHero, horizonManifesto, w1);
    bgHorizon = mix(bgHorizon, horizonWorks, w2);
    bgHorizon = mix(bgHorizon, horizonDawn, w3);

    // 2) 极光主色、次色与高光羽缘色
    vec3 colPrimaryA = vec3(0.133, 0.961, 0.816); // #22f5d0 极光青绿
    vec3 colPrimaryB = vec3(0.090, 0.930, 0.790); // 翠青
    vec3 colPrimaryC = vec3(0.659, 0.333, 0.969); // #a855f7 电紫星云
    vec3 colPrimaryD = vec3(0.984, 0.749, 0.141); // #fbbf24 破晓鎏金

    vec3 colSecondaryA = vec3(0.220, 0.741, 0.973); // #38bdf8 天空冰蓝
    vec3 colSecondaryB = vec3(0.320, 0.840, 0.980); // 极地冰蓝
    vec3 colSecondaryC = vec3(0.133, 0.961, 0.816); // 冰青
    vec3 colSecondaryD = vec3(0.220, 0.741, 0.973); // 青蓝暮辉

    vec3 colAccentA = vec3(0.560, 0.360, 0.960); // 紫罗兰微光
    vec3 colAccentB = vec3(0.750, 0.960, 1.000); // 冰川银白
    vec3 colAccentC = vec3(0.380, 0.450, 0.980); // 靛蓝星芒
    vec3 colAccentD = vec3(0.980, 0.560, 0.320); // 破晓微霞

    vec3 auroraPrimary = mix(colPrimaryA, colPrimaryB, w1);
    auroraPrimary = mix(auroraPrimary, colPrimaryC, w2);
    auroraPrimary = mix(auroraPrimary, colPrimaryD, w3);

    vec3 auroraSecondary = mix(colSecondaryA, colSecondaryB, w1);
    auroraSecondary = mix(auroraSecondary, colSecondaryC, w2);
    auroraSecondary = mix(auroraSecondary, colSecondaryD, w3);

    vec3 auroraAccent = mix(colAccentA, colAccentB, w1);
    auroraAccent = mix(auroraAccent, colAccentC, w2);
    auroraAccent = mix(auroraAccent, colAccentD, w3);

    // -------------------------------------------------------
    // 深空背景渐变 + 宇宙银河星云微雾
    // -------------------------------------------------------
    float horizonBand = exp(-abs(elev + 0.12) * 3.1);
    float zenithFade = smoothstep(-0.35, 0.78, elev);
    vec3 color = mix(bgVoid, bgHorizon, horizonBand * 0.72);
    color = mix(color, bgVoid * 0.72, zenithFade * 0.55);

    // 3D Simplex 流动深空星云雾
    vec3 nebulaCoord = parallaxDir * 2.25 + vec3(t * 0.018, -t * 0.012, p * 0.9);
    float neb1 = snoise(nebulaCoord) * 0.5 + 0.5;
    float neb2 = highQ ? (snoise(nebulaCoord * 2.15 + vec3(neb1 * 1.15, -neb1 * 0.75, 2.3)) * 0.5 + 0.5) : neb1;
    float nebulaMask = pow(max(clamp(neb1 * neb2, 0.0, 1.0), 0.0001), 1.85);

    vec3 nebulaTint = mix(auroraSecondary, auroraAccent, smoothstep(0.2, 0.85, neb2));
    color += nebulaTint * nebulaMask * (0.16 + uAudioEnergy * 0.08);

    // -------------------------------------------------------
    // 三层丝绸极光帘幕叠加
    // -------------------------------------------------------
    float curtain1 = auroraCurtain(skyUv + vec2(0.0, 0.03), t * 0.65, 1.15, 0.12, 1.35, highQ);
    float curtain2 = auroraCurtain(skyUv * vec2(1.18, 1.0) + vec2(1.85, -0.05), t * 0.48 + 4.3, 1.45, 0.28, 1.50, highQ);
    float curtain3 = highQ
      ? auroraCurtain(skyUv * vec2(0.86, 1.08) + vec2(-2.1, 0.08), t * 0.36 + 9.7, 0.88, -0.04, 1.65, false)
      : 0.0;

    // 视角边界柔和衰减，保持中央至两侧如穹顶弧线展开
    float skyArc = smoothstep(-0.52, 0.12, elev) * smoothstep(1.22, 0.25, elev);
    float audioPulse = 1.0 + uAudioEnergy * 0.48;

    // 垂向内部色彩梯度（下沿偏主色，上沿飘逸过渡至次色与微霞）
    float grad1 = smoothstep(0.02, 0.55, elev);
    vec3 c1Col = mix(auroraPrimary, auroraSecondary, grad1 * 0.75);
    vec3 c2Col = mix(auroraSecondary, auroraAccent, smoothstep(0.12, 0.65, elev) * 0.82);
    vec3 c3Col = mix(auroraPrimary * 0.85, auroraAccent, 0.55);

    vec3 auroraLight = c1Col * curtain1 * 0.72
                     + c2Col * curtain2 * 0.56
                     + c3Col * curtain3 * 0.34;

    // 在极光高能量交汇区补一点通透冰白柔辉
    float peakGlow = pow(max(clamp(curtain1 * 0.65 + curtain2 * 0.5, 0.0, 1.35), 0.0001), 2.4);
    auroraLight += mix(vec3(0.82, 0.98, 1.0), auroraPrimary, 0.42) * peakGlow * 0.26;

    color += auroraLight * skyArc * audioPulse * 0.92;

    // 地平线下方柔和极光海面微反射光晕（营造“苍穹无界”的上下通透感）
    float lowerQ = (elev + 0.36) * 2.8;
    float lowerGlow = exp(-(lowerQ * lowerQ)) * (0.28 + 0.42 * (curtain1 + curtain2));
    color += mix(auroraSecondary, auroraPrimary, 0.4) * lowerGlow * 0.16;

    // 远景微星（避免被极光盖死，但在亮极光区略微衰减更真实）
    float auroraCover = clamp((curtain1 + curtain2) * 0.65, 0.0, 0.82);
    color += backgroundStarLayer(parallaxDir, t) * (1.0 - auroraCover * 0.65);

    // 破晓章节额外补一抹地平暖金晨晕
    float dawnQ = (elev + 0.08) * 3.8;
    float dawnRim = exp(-(dawnQ * dawnQ)) * exp(-abs(az) * 0.75) * w3;
    color += vec3(0.984, 0.749, 0.141) * dawnRim * (0.24 + uAudioEnergy * 0.12);

    // 电影级柔和色调压缩（防止局部过曝失真，保留暗部文字高对比可读性）
    color = color / (1.0 + color * 0.52);
    color = pow(max(color, vec3(0.0001)), vec3(0.97));

    // 消除深空 8-bit 颜色断层（轻微三角分布屏幕抖动）
    float dither = (hash12(gl_FragCoord.xy + fract(uTime * 13.7)) - 0.5) / 255.0;
    color += dither;

    gl_FragColor = vec4(color, 1.0);
  }
`;
