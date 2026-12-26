/**
 * 高性能非 React 实时状态总线
 * 用于在 Lenis / GSAP / Web Audio / Three.js useFrame 之间以 60 FPS 零重渲染同步数据
 */
export type QualityMode = 'high' | 'lite';
export type SectionId = 'hero' | 'manifesto' | 'works' | 'playground' | 'contact';

export const scrollStore = {
  /** 全局滚动进度 0..1 */
  progress: 0,
  /** Lenis 滚动瞬时速度 */
  velocity: 0,
  /** 归一化鼠标位置 -1..1 */
  mouseX: 0,
  mouseY: 0,
  /** Web Audio 实时低频能量 0..1 */
  audioEnergy: 0,
  /** 当前音频是否正在播放 */
  isAudioPlaying: false,
  /** 渲染画质档位 */
  quality: 'high' as QualityMode,
  /** 当前视口激活章节 */
  activeSection: 'hero' as SectionId,
};
