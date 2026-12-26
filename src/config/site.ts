import type { SiteConfig } from '../types/site';

/**
 * ============================================================================
 *  UNBOUND · 苍穹破界 —— 个人网站独立配置文件
 * ============================================================================
 *  使用说明：
 *  你只需修改这一个文件，即可将整站 100% 替换为你的个人资料：
 *    1. `brand`     : 修改你的品牌代号、昵称、所在地、邮箱与页脚文案
 *    2. `hero`      : 修改首屏巨幅标题、副文案与双行动按钮
 *    3. `manifesto` : 修改你的自由宣言、核心维度卡片与航标数据
 *    4. `projects`  : 增删或替换作品集（封面图放在 public/images/ 目录下）
 *    5. `playground`: 调整 Web Audio 氛围音乐的曲目名与情绪标签
 *    6. `contact`   : 替换你的社交链接与初始星际回响留言
 * ============================================================================
 */
export const siteConfig: SiteConfig = {
  brand: {
    code: 'UNBOUND',
    name: {
      zh: '逐光者 · Lumen',
      en: 'Lumen · Unbound',
    },
    tagline: {
      zh: '破界而行 · 向光而生',
      en: 'Beyond Orbit · Into Light',
    },
    location: {
      zh: '地球轨道 · UTC+8',
      en: 'Earth Orbit · UTC+8',
    },
    status: {
      zh: '开放自由创作与协作',
      en: 'Open for Creative Voyages',
    },
    email: 'hello@unbound.studio',
    copyright: {
      zh: '© 2026 UNBOUND · 苍穹破界 — 献给所有不被定义的心灵',
      en: '© 2026 UNBOUND — For every soul that refuses a cage',
    },
    customizeNote: {
      zh: '编辑 src/config/site.ts 即可一键替换全部个人资料、作品与宣言。',
      en: 'Edit src/config/site.ts to personalize every word, link, and showcase.',
    },
  },

  seo: {
    title: {
      zh: 'UNBOUND · 苍穹破界 — 自由主题 3D 个人空间',
      en: 'UNBOUND — Cosmic Aurora 3D Personal Universe',
    },
    description: {
      zh: '以苍穹极光、实时 WebGL 与氛围声景构筑的自由主题 3D 个人网站。',
      en: 'An interactive 3D personal universe crafted with WebGL aurora shaders, spatial motion, and generative sound.',
    },
  },

  hero: {
    eyebrow: {
      zh: '2026 个人数字宇宙 // 自由宣言',
      en: '2026 PERSONAL UNIVERSE // FREEDOM MANIFESTO',
    },
    titleLine1: 'UNBOUND',
    titleLine2: 'FREEDOM',
    subtitle: {
      zh: '当夜空裂开第一道极光，万有引力便不再是边界。\n我用代码、光影与声波，在旷野与星海之间建造一座没有围墙的自由之境。',
      en: 'When the first aurora fractures the dark, gravity ceases to be a wall.\nI weave code, light, and sound into an open horizon between wilderness and starlight.',
    },
    ctaPrimary: {
      zh: '探索星海作品',
      en: 'Explore Works',
    },
    ctaSecondary: {
      zh: '进入自由星画',
      en: 'Enter Star Atelier',
    },
    scrollHint: {
      zh: '向下滚动 · 开启破晓旅程',
      en: 'Scroll to ascend into dawn',
    },
    badgeLabel: {
      zh: '实时 WebGL 极光渲染',
      en: 'REAL-TIME WEBGL AURORA',
    },
  },

  manifesto: {
    eyebrow: {
      zh: '01 / 自由宣言',
      en: '01 / THE MANIFESTO',
    },
    heading: {
      zh: '自由不是逃离，而是拥有定义地平线的权利。',
      en: 'Freedom is not escape—it is the right to draw your own horizon.',
    },
    lines: [
      {
        zh: '我们拒绝被塞进平庸的模板，',
        en: 'We refuse to be folded into tired templates,',
      },
      {
        zh: '宁愿在未知的夜航里追逐一道极光。',
        en: 'choosing instead to chase aurora across uncharted night skies.',
      },
      {
        zh: '每一行优雅的代码，都是一次挣脱重力的起跳；',
        en: 'Every crafted line of code is a leap beyond gravity;',
      },
      {
        zh: '每一帧呼吸的光影，都是灵魂向宇宙发出的回响。',
        en: 'every breathing frame of light is an echo sent into infinity.',
      },
      {
        zh: '保持锋利，保持好奇，保持永不熄灭的旷野之心。',
        en: 'Stay luminous, stay curious, stay fiercely untamed.',
      },
    ],
    pillars: [
      {
        id: 'mind',
        index: 'I',
        title: { zh: '思想无界', en: 'Limitless Mind' },
        subtitle: { zh: 'UNCONSTRAINED THOUGHT', en: 'UNCONSTRAINED THOUGHT' },
        body: {
          zh: '不被单一学科或身份束缚。在工程、艺术、哲学与音乐的交叉点上自由迁徙，让直觉与理性相互点亮。',
          en: 'Unbound by a single title or silo. Moving fluidly across engineering, art, philosophy, and sound so intuition and rigor ignite each other.',
        },
        accent: '#22f5d0',
      },
      {
        id: 'craft',
        index: 'II',
        title: { zh: '创造无疆', en: 'Frontier Craft' },
        subtitle: { zh: 'LIVING INTERFACES', en: 'LIVING INTERFACES' },
        body: {
          zh: '把屏幕变成有温度的画布与舞台。追求极致帧率、丝滑阻尼与电影级光影，让每一次点击都令人怦然心动。',
          en: 'Turning cold glass into a living stage. Obsessing over fluid frame rates, tactile inertia, and cinema-grade lighting in every gesture.',
        },
        accent: '#38bdf8',
      },
      {
        id: 'spirit',
        index: 'III',
        title: { zh: '灵魂御风', en: 'Windborn Spirit' },
        subtitle: { zh: 'RADICAL AUTONOMY', en: 'RADICAL AUTONOMY' },
        body: {
          zh: '以热爱为罗盘，以长期主义为帆。在喧嚣世界里守住自己的节奏，独立思考，肆意生长，坦荡发光。',
          en: 'Guided by passion as compass and patience as sail. Guarding a quiet rhythm amidst the noise—thinking independently and glowing boldly.',
        },
        accent: '#fbbf24',
      },
    ],
    stats: [
      { value: 60, suffix: ' FPS', label: { zh: '实时光影帧率目标', en: 'Realtime Motion Target' } },
      { value: 8000, suffix: '+', label: { zh: 'GPU 交互星尘粒子', en: 'GPU Interactive Stars' } },
      { value: 3, suffix: ' Tracks', label: { zh: '程序化氛围声景', en: 'Generative Soundscapes' } },
      { value: 100, suffix: '%', label: { zh: '开源自由定制灵魂', en: 'Open & Customizable' } },
    ],
  },

  projects: {
    eyebrow: {
      zh: '02 / 精选作品',
      en: '02 / SELECTED WORKS',
    },
    heading: {
      zh: '穿越光年，留下的造物坐标。',
      en: 'Coordinates of light left across the void.',
    },
    subheading: {
      zh: '点击任意卡片展开沉浸详情，或使用分类胶囊自由切换维度。',
      en: 'Select any artifact to inspect its story, or filter across creative dimensions.',
    },
    categories: [
      { key: 'all', label: { zh: '全部维度', en: 'All' } },
      { key: '3d', label: { zh: '3D 与光影', en: '3D & WebGL' } },
      { key: 'creative', label: { zh: '创意应用', en: 'Creative Apps' } },
      { key: 'ai', label: { zh: 'AI 与系统', en: 'AI & Systems' } },
    ],
    items: [
      {
        id: 'aurora-engine',
        index: '01',
        title: { zh: '苍穹极光引擎', en: 'Aurora Fluid Engine' },
        subtitle: { zh: '实时 GLSL 极光与折射晶体渲染内核', en: 'Real-time GLSL Aurora & Crystal Shader Core' },
        category: '3d',
        year: '2026',
        role: { zh: '架构与着色器设计', en: 'Architecture & Shaders' },
        coverImage: `${import.meta.env.BASE_URL}images/work-aurora-engine.jpg`,
        accentFrom: '#22f5d0',
        accentTo: '#38bdf8',
        summary: {
          zh: '基于多层 FBM 噪声与菲涅尔色散构建的轻量 WebGL 氛围渲染引擎，零外部贴图即可呈现电影级极光穹顶。',
          en: 'A lightweight WebGL atmosphere engine driven by layered FBM noise and Fresnel dispersion—zero external HDRIs required.',
        },
        description: {
          zh: '为了让个人作品与数字展览在任何设备上都能秒开并拥有媲美离线渲染的氛围感，我将大气散射、极光帘幕与晶体折射浓缩进不到 12KB 的自定义着色器管线。它支持音频低频共振、滚动色温演化与自适应画质降级。',
          en: 'Built to deliver cinema-grade atmospheric visuals instantly across any device, this engine compresses aurora curtains, volumetric glow, and crystal dispersion into under 12KB of custom GLSL shaders—complete with audio reactivity and adaptive quality tiers.',
        },
        highlights: [
          { zh: '全流程无外链贴图，纯 GPU 程序化光影生成', en: 'Zero external HDRIs; 100% procedural GPU lighting' },
          { zh: '支持深空蓝到破晓金的无缝滚动色温插值', en: 'Smooth scroll-driven chromatic progression from night to dawn' },
          { zh: '内置 WebGL 上下文丢失监测与 2D 优雅降级方案', en: 'Graceful WebGL loss recovery with 2D aurora fallback' },
        ],
        metrics: [
          { label: { zh: '着色器体积', en: 'Shader Core' }, value: '11.4 KB' },
          { label: { zh: '目标帧率', en: 'Target FPS' }, value: '60 FPS' },
          { label: { zh: '粒子吞吐', en: 'Particles' }, value: '8,000+' },
        ],
        tags: ['Three.js', 'GLSL', 'React Three Fiber', 'WebGL2'],
        liveUrl: '#playground',
        repoUrl: 'https://github.com',
      },
      {
        id: 'wing-os',
        index: '02',
        title: { zh: '无界空间桌面', en: 'Wing Spatial OS' },
        subtitle: { zh: '液态玻璃与星轨隐喻的浏览器工作台', en: 'Liquid-Glass Orbital Workspace Concept' },
        category: 'creative',
        year: '2026',
        role: { zh: '交互概念与前端实现', en: 'Interaction & Frontend' },
        coverImage: `${import.meta.env.BASE_URL}images/work-wing-os.jpg`,
        accentFrom: '#38bdf8',
        accentTo: '#a855f7',
        summary: {
          zh: '打破传统矩形窗口束缚，用半透明弧面玻璃、弹性阻尼手势与自由画布重构未来个人创作桌面。',
          en: 'Reimagining the personal workspace with translucent glass layers, spring-physics gestures, and an infinite orbital canvas.',
        },
        description: {
          zh: '灵感来自太空舱观察窗与北欧极简建筑。所有笔记、画布与终端窗口都像失重星体一样悬浮在深空背景中，根据专注度自动调节景深与透光率，让深度思考成为一种纯粹的视觉享受。',
          en: 'Inspired by orbital observation domes and Nordic glass architecture, notes, canvases, and widgets float gracefully in dark space—automatically modulating depth blur and refraction according to your active focus.',
        },
        highlights: [
          { zh: '基于物理弹簧的磁吸窗口停靠与层次缩放', en: 'Spring-physics magnetic snapping and depth hierarchy' },
          { zh: '自研极简快捷键指挥面板，全程无需鼠标切换', en: 'Keyboard-first command constellation for zero-friction flow' },
          { zh: '日夜与极光三套情绪主题毫秒级平滑过渡', en: 'Instant mood switching across cosmic glass palettes' },
        ],
        metrics: [
          { label: { zh: '交互延迟', en: 'Input Latency' }, value: '< 8 ms' },
          { label: { zh: '设计组件', en: 'Primitives' }, value: '42' },
          { label: { zh: '灵感主题', en: 'Themes' }, value: '3 Modes' },
        ],
        tags: ['React 19', 'TypeScript', 'GSAP', 'Design System'],
        liveUrl: '#playground',
        repoUrl: 'https://github.com',
      },
      {
        id: 'echo-synth',
        index: '03',
        title: { zh: '星尘声景合成器', en: 'Echo Starlight Synth' },
        subtitle: { zh: '零外链 Web Audio 氛围音乐与粒子共振台', en: 'Procedural Web Audio Ambient Synthesizer' },
        category: 'creative',
        year: '2025',
        role: { zh: '声学算法与视觉联动', en: 'Audio DSP & Visuals' },
        coverImage: `${import.meta.env.BASE_URL}images/work-echo-synth.jpg`,
        accentFrom: '#22f5d0',
        accentTo: '#fbbf24',
        summary: {
          zh: '完全在浏览器端实时演算的五声音阶环境合成器，将和弦泛音实时转化为跃动的星尘波形与极光呼吸。',
          en: 'An in-browser pentatonic ambient synthesizer translating harmonic overtones into dancing starlight waves and living aurora.',
        },
        description: {
          zh: '传统背景音乐受限于大体积音频文件与加载延迟。Echo Synth 直接用振荡器、双二阶滤波器、卷积混响与延迟反馈网络实时作曲，让每一次打开页面都听见独一无二的宇宙微风。',
          en: 'Instead of heavy MP3 streams, Echo Synth composes live using oscillators, resonant filters, feedback delays, and filtered wind noise—ensuring every listening session feels subtly alive and unique.',
        },
        highlights: [
          { zh: '零外部音频文件请求，断网亦能瞬时奏响', en: 'Zero external audio assets; plays instantly offline' },
          { zh: '32 频段实时频谱分析驱动全站 3D 极光律动', en: '32-band FFT spectrum drives global 3D aurora breathing' },
          { zh: '支持三首自由情绪预设与丝滑无爆音淡入淡出', en: 'Three curated soundscapes with click-free gain envelopes' },
        ],
        metrics: [
          { label: { zh: '外部音频依赖', en: 'External Files' }, value: '0 KB' },
          { label: { zh: '声景乐章', en: 'Soundscapes' }, value: '3 Live' },
          { label: { zh: '频谱采样', en: 'FFT Bands' }, value: '32 Ch' },
        ],
        tags: ['Web Audio API', 'FFT', 'Canvas 2D', 'DSP'],
        liveUrl: '#playground',
        repoUrl: 'https://github.com',
      },
      {
        id: 'horizon-ai',
        index: '04',
        title: { zh: '星网思维图谱', en: 'Horizon AI Constellation' },
        subtitle: { zh: '多模态知识星系与自由灵感协作网络', en: 'Multimodal Neural Constellation & Agent Graph' },
        category: 'ai',
        year: '2026',
        role: { zh: '系统设计与全栈开发', en: 'Systems & Full-Stack' },
        coverImage: `${import.meta.env.BASE_URL}images/work-horizon-ai.jpg`,
        accentFrom: '#a855f7',
        accentTo: '#38bdf8',
        summary: {
          zh: '把零散阅读、笔记与多智能体推理可视化为可漫游的发光星系，让隐蔽的知识联结自然浮现。',
          en: 'Transforming scattered notes, research, and multi-agent reasoning into a navigable glowing galaxy of living ideas.',
        },
        description: {
          zh: '面对信息洪流，线性文件夹已难以承载网状灵感。Horizon 将语义向量映射为三维星空坐标，让你像航海家一样在思维星座间缩放穿梭，随时唤醒 AI 协作体延伸新的航线。',
          en: 'Linear folders cannot hold nonlinear imagination. Horizon projects semantic embeddings into a navigable star map, inviting you to drift between clusters of thought and summon AI collaborators along any vector.',
        },
        highlights: [
          { zh: '语义聚类自动生成星座连线与主题引力中心', en: 'Semantic clustering automatically draws constellation links' },
          { zh: '多 Agent 并行推演过程透明可视化与实时打断', en: 'Live visual orchestration for parallel multi-agent workflows' },
          { zh: '本地优先存储策略，个人灵感资产完全归自己所有', en: 'Local-first privacy model keeping every thought yours' },
        ],
        metrics: [
          { label: { zh: '节点渲染', en: 'Live Nodes' }, value: '5,000+' },
          { label: { zh: '检索响应', en: 'Recall Speed' }, value: '45 ms' },
          { label: { zh: '协作模式', en: 'Agent Modes' }, value: 'Swarm' },
        ],
        tags: ['TypeScript', 'Multi-Agent', 'Embeddings', 'WebGL'],
        liveUrl: '#contact',
        repoUrl: 'https://github.com',
      },
      {
        id: 'solaris-chronicle',
        index: '05',
        title: { zh: '光年美术馆', en: 'Solaris Chronicle' },
        subtitle: { zh: '镜面湖畔的交互式 3D 数字艺术展厅', en: 'Mirror-Lake Interactive 3D Digital Gallery' },
        category: '3d',
        year: '2025',
        role: { zh: '创意导演与空间叙事', en: 'Creative Direction' },
        coverImage: `${import.meta.env.BASE_URL}images/work-solaris-chronicle.jpg`,
        accentFrom: '#fbbf24',
        accentTo: '#22f5d0',
        summary: {
          zh: '以建筑级尺度感呈现的数字艺术叙事空间，观者在极光天幕与镜面黑水之间漫步阅读光影手稿。',
          en: 'An architectural digital gallery where visitors wander between monolithic light sculptures and a mirror-black horizon.',
        },
        description: {
          zh: '摒弃喧闹的页面堆叠，Solaris Chronicle 用大量呼吸留白、克制的衬线排版与长距离缓慢镜头运动，为每一位来访者营造仿佛置身冰岛极光美术馆般的静谧震撼。',
          en: 'Replacing cluttered layouts with vast breathing room, poetic serif typography, and deliberate slow camera arcs, Solaris Chronicle evokes the quiet awe of standing inside an aurora pavilion.',
        },
        highlights: [
          { zh: '滚动进度与空间镜头曲线严密同步，一镜到底', en: 'Scroll-locked camera spline creating a seamless single take' },
          { zh: '大留白衬线与无衬线混排，兼顾东方意境与现代感', en: 'Editorial bilingual pairing balancing calm craft and drama' },
          { zh: '全尺寸响应式适配，手机端同样流畅沉浸', en: 'Fully responsive choreography tailored for mobile viewports' },
        ],
        metrics: [
          { label: { zh: '叙事章节', en: 'Chapters' }, value: '5 Acts' },
          { label: { zh: '首屏加载', en: 'First Paint' }, value: '0.8 s' },
          { label: { zh: '视觉好评', en: 'Showcase Score' }, value: '9.8/10' },
        ],
        tags: ['Lenis', 'GSAP', 'Three.js', 'Editorial'],
        liveUrl: '#manifesto',
        repoUrl: 'https://github.com',
      },
      {
        id: 'nomad-lab',
        index: '06',
        title: { zh: '游牧编码实验室', en: 'Nomad Geometry Lab' },
        subtitle: { zh: '开源生成艺术与数学形态变形工具集', en: 'Open-Source Generative Art & Morphing Lab' },
        category: 'ai',
        year: '2026',
        role: { zh: '发起人与核心作者', en: 'Creator & Maintainer' },
        coverImage: `${import.meta.env.BASE_URL}images/work-nomad-lab.jpg`,
        accentFrom: '#38bdf8',
        accentTo: '#22f5d0',
        summary: {
          zh: '汇集自由之翼、螺旋星系与莫比乌斯星环等参数化点云算法，支持交互手绘与高分辨率截图导出。',
          en: 'A collection of parametric point-cloud algorithms—wings, galaxies, and orbital halos—with live sketching and PNG export.',
        },
        description: {
          zh: '数学从来不是冰冷的公式，而是宇宙写下的诗歌。这个开源实验项目把复杂的三维曲面投影、流体阻尼与色彩混合封装为可玩、可改、可一键导出壁纸的灵感游乐场。',
          en: 'Mathematics is the poetry the universe writes. This open-source lab turns parametric surfaces, fluid damping, and additive light blending into an approachable canvas where anyone can paint and export starlight.',
        },
        highlights: [
          { zh: '内置 4 套实时数学形态变形与超新星爆发物理', en: 'Four smooth morph targets plus supernova release physics' },
          { zh: '支持鼠标与触控“御风绘星”，轨迹自动融入阵型', en: 'Touch and mouse trail drawing that melts into live formations' },
          { zh: '一键将当下创作导出为超清透明感 PNG 星图壁纸', en: 'One-click high-res PNG capture for instant keepsakes' },
        ],
        metrics: [
          { label: { zh: '形态算法', en: 'Formations' }, value: '4 Live' },
          { label: { zh: '调色星域', en: 'Palettes' }, value: '4 Sets' },
          { label: { zh: '自由绘星', en: 'Export' }, value: 'PNG HD' },
        ],
        tags: ['Canvas API', 'Parametric Math', 'Open Source', 'UX'],
        liveUrl: '#playground',
        repoUrl: 'https://github.com',
      },
    ],
  },

  playground: {
    eyebrow: {
      zh: '03 / 自由游乐场',
      en: '03 / FREEDOM PLAYGROUND',
    },
    heading: {
      zh: '御风绘星，让光影与声波随你共振。',
      en: 'Paint with starlight. Tune the aurora to your pulse.',
    },
    subheading: {
      zh: '在画布上按住拖动绘制自由星轨，切换 3D 数学形态、释放超新星，并开启苍穹氛围声景。',
      en: 'Drag across the canvas to sketch living stardust trails, morph 3D formations, detonate a supernova, and awaken the ambient synth.',
    },
    tracks: [
      {
        id: 'aurora-drift',
        index: '01',
        title: { zh: '苍穹极光 · Aurora Drift', en: 'Aurora Drift' },
        mood: { zh: '空灵五声音阶 · 星铃泛音', en: 'Ethereal Pentatonic · Star Chimes' },
        keySignature: 'D Major 9',
        bpm: 64,
        accent: '#22f5d0',
      },
      {
        id: 'dawn-horizon',
        index: '02',
        title: { zh: '破晓星海 · Dawn Horizon', en: 'Dawn Horizon' },
        mood: { zh: '温暖大七和弦 · 缓慢脉冲', en: 'Warm Maj7 Pads · Heartbeat Pulse' },
        keySignature: 'F Major 7',
        bpm: 72,
        accent: '#fbbf24',
      },
      {
        id: 'solar-wind',
        index: '03',
        title: { zh: '旷野御风 · Solar Wind', en: 'Solar Wind' },
        mood: { zh: '深空滤波海风 · 宏大共振', en: 'Filtered Cosmic Wind · Deep Harmony' },
        keySignature: 'A Minor 11',
        bpm: 58,
        accent: '#a855f7',
      },
    ],
  },

  contact: {
    eyebrow: {
      zh: '04 / 星际回响',
      en: '04 / SIGNAL & ECHO WALL',
    },
    heading: {
      zh: '自由的灵魂，终将在同一片星海重逢。',
      en: 'Free spirits always find each other under the same sky.',
    },
    subheading: {
      zh: '无论是创意合作、开源交流，还是单纯想留下一句关于自由的话，都欢迎向这片苍穹发送信号。',
      en: 'Whether for bold collaborations, open-source dialogues, or a quiet note about freedom—leave a star in the echo wall.',
    },
    availability: {
      zh: '正在探索下一段有趣的数字创作旅程',
      en: 'Currently charting the next creative expedition',
    },
    socials: [
      { id: 'github', label: 'GitHub', handle: '@unbound-lumen', href: 'https://github.com', icon: 'github' },
      { id: 'twitter', label: 'X / Twitter', handle: '@lumen_unbound', href: 'https://x.com', icon: 'twitter' },
      { id: 'email', label: 'Email', handle: 'hello@unbound.studio', href: 'mailto:hello@unbound.studio', icon: 'mail' },
      { id: 'site', label: 'Journal', handle: 'unbound.studio', href: '#hero', icon: 'globe' },
    ],
    defaultEchoes: [
      {
        id: 'echo-1',
        author: 'Nova · 观星者',
        message: {
          zh: '愿你永远保有一双不被世俗框住的眼睛，和随时启程的勇气。',
          en: 'May you always keep eyes that see past the walls and the courage to depart.',
        },
        color: 'cyan',
        timestamp: '2026-12-20',
        isDefault: true,
      },
      {
        id: 'echo-2',
        author: 'Aether · 破浪者',
        message: {
          zh: '代码也可以是浪漫的诗行，把极光装进屏幕太美了。',
          en: 'Code can be pure poetry—bottling an aurora inside a screen is magic.',
        },
        color: 'gold',
        timestamp: '2026-12-22',
        isDefault: true,
      },
      {
        id: 'echo-3',
        author: 'Lyra · 逐风人',
        message: {
          zh: '真正的自由，是敢于在安静的夜里听见自己真实的心跳。',
          en: 'True freedom is daring to hear your own heartbeat in the quiet of the night.',
        },
        color: 'violet',
        timestamp: '2026-12-24',
        isDefault: true,
      },
      {
        id: 'echo-4',
        author: 'Orion · 远航者',
        message: {
          zh: '星海无垠，不必急着抵达终点，尽情享受飞翔本身。',
          en: 'The sky is endless—no need to rush the destination, savor the flight itself.',
        },
        color: 'sky',
        timestamp: '2026-12-25',
        isDefault: true,
      },
    ],
  },
};
