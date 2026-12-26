/**
 * UNBOUND · 苍穹破界 — Hero 核心 3D 图腾「破界之翼 · 流体棱镜」全程序化 GLSL 着色器
 * 100% 零外部 HDRI 贴图依赖：内置虚拟极光天穹反射、RGB 色散折射、薄膜干涉彩虹边缘、流光羽翼丝带与悬浮星晶
 */

const SIMPLEX_3D_CHUNK = /* glsl */ `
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
`;

// =========================================================================
// 1. 中心流体棱镜核（有机变形 + 切空间解析重算法线 + RGB 色散玻璃 + 虹彩菲涅尔）
// =========================================================================
export const prismCoreVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uAudioEnergy;
  uniform float uUnfold;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vDisplacement;
  varying vec3 vLocalPos;

  ${SIMPLEX_3D_CHUNK}

  float getDisplacement(vec3 p) {
    float t = uTime * 0.42;
    float n1 = snoise(p * 1.18 + vec3(t, -t * 0.68, t * 0.52));
    float n2 = snoise(p * 2.35 - vec3(t * 0.85, t * 0.55, -t * 0.4)) * 0.42;
    // 轻微对称羽棱雕琢感
    float facetPulse = sin(p.y * 3.8 + uTime * 0.7) * 0.04;
    float amp = 0.165 + uAudioEnergy * 0.105 + uUnfold * 0.08;
    return (n1 + n2) * amp + facetPulse;
  }

  void main() {
    float radius = length(position);
    vec3 dir = position / max(radius, 0.0001);
    float disp = getDisplacement(dir);
    vec3 displaced = dir * (radius + disp);

    // 构造精确球面正交切空间，通过有限差分重算平滑变形法线，保证玻璃折射和镜面高光极其锐利通透
    vec3 upRef = abs(dir.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangent = normalize(cross(upRef, dir));
    vec3 bitangent = normalize(cross(dir, tangent));

    float eps = 0.025;
    vec3 dirT = normalize(dir + tangent * eps);
    vec3 dirB = normalize(dir + bitangent * eps);
    vec3 displacedT = dirT * (radius + getDisplacement(dirT));
    vec3 displacedB = dirB * (radius + getDisplacement(dirB));

    vec3 recomputedNormal = normalize(cross(displacedT - displaced, displacedB - displaced));
    if (dot(recomputedNormal, dir) < 0.0) {
      recomputedNormal = -recomputedNormal;
    }

    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * recomputedNormal);
    vDisplacement = disp;
    vLocalPos = displaced;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const prismCoreFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uProgress;
  uniform float uAudioEnergy;
  uniform float uOpacity;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying float vDisplacement;
  varying vec3 vLocalPos;

  // 彩虹光谱余弦调色盘（薄膜干涉）
  vec3 iridescencePalette(float t) {
    vec3 a = vec3(0.48, 0.62, 0.78);
    vec3 b = vec3(0.46, 0.42, 0.42);
    vec3 c = vec3(1.00, 1.00, 1.00);
    vec3 d = vec3(0.05, 0.28, 0.56);
    return a + b * cos(6.28318 * (c * t + d));
  }

  // 100% 程序化 360° 极光演播室环境采样（绝不黑屏，永不依赖外部 HDRI）
  vec3 sampleProceduralAuroraEnv(vec3 dir, float t) {
    vec3 d = normalize(dir);
    float y = d.y;

    // 宇宙深底渐变
    vec3 env = mix(vec3(0.025, 0.055, 0.14), vec3(0.06, 0.14, 0.28), smoothstep(-0.8, 0.85, y));

    // 主流动极光丝带反射（用乘法平方替代 pow(x, 2.0)，彻底规避负数 NaN）
    float b1 = (y - 0.22 - 0.18 * sin(d.x * 3.2 + t * 0.65)) * 4.2;
    float b2 = (y + 0.16 - 0.15 * cos(d.z * 2.8 - t * 0.48)) * 4.8;
    float b3 = (d.x * 0.65 + y * 0.75 - 0.35 * sin(d.z * 2.4 + t * 0.35)) * 5.2;
    float band1 = exp(-(b1 * b1));
    float band2 = exp(-(b2 * b2));
    float band3 = exp(-(b3 * b3));

    vec3 cCyan   = vec3(0.133, 0.961, 0.816); // #22f5d0
    vec3 cSky    = vec3(0.220, 0.741, 0.973); // #38bdf8
    vec3 cViolet = vec3(0.659, 0.333, 0.969); // #a855f7
    vec3 cGold   = vec3(0.984, 0.749, 0.141); // #fbbf24

    env += cCyan * band1 * 1.45;
    env += mix(cSky, cViolet, 0.48 + 0.4 * sin(t * 0.3 + d.x)) * band2 * 1.25;
    env += mix(cGold, cCyan, 0.52) * band3 * 0.68;

    // 柔和演播室高光柔光箱（赋予晶体高级镜面反射条纹）
    float keyLight = pow(max(dot(d, normalize(vec3(0.55, 0.72, 0.42))), 0.0001), 18.0);
    float rimLight = pow(max(dot(d, normalize(vec3(-0.78, 0.35, -0.52))), 0.0001), 12.0);
    float fillLight = pow(max(dot(d, normalize(vec3(0.2, -0.82, 0.55))), 0.0001), 9.0);

    env += vec3(0.94, 0.99, 1.0) * keyLight * 2.35;
    env += cCyan * rimLight * 1.45;
    env += cViolet * fillLight * 0.95;

    return env;
  }

  void main() {
    if (uOpacity <= 0.002) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    float NdotV = clamp(dot(N, V), 0.0, 1.0);

    // 强化物理感 Fresnel
    float oneMinusNV = max(1.0 - NdotV, 0.0001);
    float fresnel = pow(oneMinusNV, 2.85);
    float fresnelSharp = pow(oneMinusNV, 5.0);

    // 1. RGB 三通道色散折射采样
    vec3 refrR = refract(-V, N, 1.0 / 1.18);
    vec3 refrG = refract(-V, N, 1.0 / 1.25);
    vec3 refrB = refract(-V, N, 1.0 / 1.33);

    vec3 envRefr;
    envRefr.r = sampleProceduralAuroraEnv(refrR, uTime).r;
    envRefr.g = sampleProceduralAuroraEnv(refrG, uTime).g;
    envRefr.b = sampleProceduralAuroraEnv(refrB, uTime).b;

    // 2. 外部镜面环境反射（带微弱色散偏移）
    vec3 R = reflect(-V, N);
    vec3 envRefl;
    envRefl.r = sampleProceduralAuroraEnv(R + N * 0.025, uTime).r;
    envRefl.g = sampleProceduralAuroraEnv(R, uTime).g;
    envRefl.b = sampleProceduralAuroraEnv(R - N * 0.025, uTime).b;

    // 3. 薄膜干涉彩虹边缘光彩
    float filmPhase = (1.0 - NdotV) * 1.45 + vDisplacement * 2.6 + uTime * 0.14 + uProgress * 0.6;
    vec3 irid = iridescencePalette(filmPhase);

    // 4. 内部能量核微辉（类似水晶内部蓄积极光能量）
    float innerEnergy = smoothstep(-0.18, 0.24, vDisplacement);
    vec3 coreTint = mix(vec3(0.08, 0.34, 0.56), vec3(0.133, 0.961, 0.816), innerEnergy);
    coreTint = mix(coreTint, vec3(0.659, 0.333, 0.969), 0.26 + 0.18 * sin(uTime * 0.5 + vLocalPos.y * 2.0));
    float sss = pow(oneMinusNV, 1.5) * 0.55 + (1.0 - fresnel) * 0.35;

    // 5. 锐利双镜面高光（模拟水晶刻面反射）
    vec3 L1 = normalize(vec3(4.5, 6.2, 5.0));
    vec3 L2 = normalize(vec3(-5.5, 2.4, -3.5));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float spec1 = pow(max(dot(N, H1), 0.0001), 96.0);
    float spec2 = pow(max(dot(N, H2), 0.0001), 42.0);

    // 合成最终液态彩虹玻璃质感
    vec3 color = mix(envRefr * 0.88 + coreTint * sss * 0.65, envRefl * 1.15, clamp(fresnel * 0.92 + 0.12, 0.0, 1.0));
    color += irid * fresnel * (0.95 + uAudioEnergy * 0.45);
    color += vec3(0.95, 1.0, 1.0) * fresnelSharp * 1.25;
    color += vec3(1.0, 0.99, 0.96) * spec1 * 1.65;
    color += vec3(0.22, 0.96, 0.86) * spec2 * 0.95;

    // 音频共振整体增辉
    color *= (1.0 + uAudioEnergy * 0.28);

    // 柔和色调映射保持玻璃高光通透不死白
    color = color / (1.0 + color * 0.36);

    // 中心适度半透可隐约窥见内芯晶格，边缘高反射接近不透明
    float alpha = clamp((0.56 + fresnel * 0.44 + spec1 * 0.25) * uOpacity, 0.0, 1.0);

    gl_FragColor = vec4(color, alpha);
  }
`;

// =========================================================================
// 2. 内部悬浮发光晶格线框着色器
// =========================================================================
export const prismInnerVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vPos;

  void main() {
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const prismInnerFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uAudioEnergy;
  uniform float uOpacity;

  varying vec3 vPos;

  void main() {
    if (uOpacity <= 0.002) discard;

    float wave = 0.5 + 0.5 * sin(vPos.y * 4.5 - uTime * 2.2 + vPos.x * 2.0);
    vec3 col = mix(vec3(0.133, 0.961, 0.816), vec3(0.984, 0.749, 0.141), wave * 0.55);
    col = mix(col, vec3(0.659, 0.333, 0.969), 0.25);

    float alpha = (0.34 + 0.28 * wave + uAudioEnergy * 0.22) * uOpacity;
    gl_FragColor = vec4(col * (1.2 + uAudioEnergy * 0.4), alpha);
  }
`;

// =========================================================================
// 3. 外围 3 条「破界流光羽翼」轨道丝带着色器（两端自然收尖 + 能量光脉扫描）
// =========================================================================
export const wingRibbonVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uAudioEnergy;
  uniform float uPhase;
  uniform float uRadius;

  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;

    // 沿轨道两端丝滑收尖（像展翅光羽笔触，绝无平切管口）
    float taper = pow(max(sin(clamp(uv.x, 0.0, 1.0) * 3.14159265), 0.0001), 0.65);
    float pulseThick = 1.0 + 0.2 * sin(uv.x * 10.0 - uTime * 2.4 + uPhase) + uAudioEnergy * 0.24;
    vec3 sculptedPos = position - normal * ((1.0 - clamp(taper * pulseThick, 0.0, 1.28)) * uRadius * 0.86);

    // 微妙风动起伏
    sculptedPos.y += sin(uv.x * 6.28318 + uTime * 1.15 + uPhase) * 0.042 * taper;

    vec4 worldPos = modelMatrix * vec4(sculptedPos, 1.0);
    vNormalDir = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const wingRibbonFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uAudioEnergy;
  uniform float uOpacity;
  uniform float uPhase;
  uniform vec3 uColorA;
  uniform vec3 uColorMid;
  uniform vec3 uColorB;

  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    if (uOpacity <= 0.002) discard;

    // 两端丝滑透明渐隐，中段饱满通透
    float endFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

    // 沿羽翼三段式瑰丽极光渐变 + 缓慢色相流转
    float colorShift = clamp(vUv.x + 0.14 * sin(uTime * 0.55 + uPhase), 0.0, 1.0);
    vec3 gradCol = colorShift < 0.5
      ? mix(uColorA, uColorMid, colorShift * 2.0)
      : mix(uColorMid, uColorB, (colorShift - 0.5) * 2.0);

    // 主流光彗星脉冲（前锋锐利、尾迹柔和拉长）
    float flow1 = fract(vUv.x * 1.25 - uTime * (0.30 + uAudioEnergy * 0.14) + uPhase);
    float d1 = flow1 - 0.5;
    float spread1 = d1 > 0.0 ? 11.0 : 4.2;
    float f1 = d1 * spread1;
    float pulse1 = exp(-(f1 * f1));

    // 反向细密微光流（增强双层辉光层次）
    float flow2 = fract(vUv.x * 2.3 + uTime * 0.21 - uPhase * 0.7);
    float f2 = (flow2 - 0.5) * 6.8;
    float pulse2 = exp(-(f2 * f2)) * 0.62;

    // 管面立体光感：边缘霓虹菲涅尔 + 轴心丝绒高光带
    float ndotv = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
    float rim = pow(max(1.0 - ndotv, 0.0001), 1.55);
    float coreSheen = pow(max(ndotv, 0.0001), 2.4);

    vec3 iceWhite = vec3(0.94, 0.99, 1.0);
    vec3 baseLayer = gradCol * (0.68 + rim * 1.15) + mix(gradCol, iceWhite, 0.45) * coreSheen * 0.42;
    vec3 pulseLayer = mix(gradCol, iceWhite, 0.72) * (pulse1 * 1.55 + pulse2 * 0.85);

    vec3 color = (baseLayer + pulseLayer) * (1.0 + uAudioEnergy * 0.38);
    // 柔和色调压缩，保持高光剔透而不死白
    color = color / (1.0 + color * 0.26);

    float alpha = endFade * (0.36 + rim * 0.44 + coreSheen * 0.18 + pulse1 * 0.55 + pulse2 * 0.26) * uOpacity;
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
  }
`;

// =========================================================================
// 4. 环绕悬浮微星晶（InstancedMesh 专用多面体星光着色器）
// =========================================================================
export const shardVertexShader = /* glsl */ `
  attribute vec3 aColor;

  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec3 vColor;

  void main() {
    vColor = aColor;

    mat4 instMat = mat4(1.0);
    #ifdef USE_INSTANCING
      instMat = instanceMatrix;
    #endif

    vec4 worldPos = modelMatrix * instMat * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * mat3(instMat) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const shardFragmentShader = /* glsl */ `
  precision highp float;

  uniform float uAudioEnergy;
  uniform float uOpacity;

  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec3 vColor;

  void main() {
    if (uOpacity <= 0.002) discard;

    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(vec3(0.5, 0.8, 0.6));

    float diff = 0.45 + 0.55 * max(dot(N, L), 0.0);
    float fresnel = pow(max(1.0 - clamp(dot(N, V), 0.0, 1.0), 0.0001), 2.2);
    float spec = pow(max(dot(reflect(-L, N), V), 0.0001), 24.0);

    vec3 col = vColor * diff * 1.15
             + mix(vColor, vec3(1.0), 0.72) * (fresnel * 0.95 + spec * 1.15);
    col *= (1.0 + uAudioEnergy * 0.4);

    float alpha = clamp((0.68 + fresnel * 0.32) * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;
