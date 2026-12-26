import { scrollStore } from '../utils/scrollStore';

interface ActiveTrackHandle {
  bus: GainNode;
  oscillators: OscillatorNode[];
  bufferSources: AudioBufferSourceNode[];
  nodes: AudioNode[];
  timers: number[];
  disposed: boolean;
}

type WebkitAudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

const TRACK_COUNT = 3;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as WebkitAudioWindow;
  return window.AudioContext ?? win.webkitAudioContext ?? null;
}

/**
 * 纯原生 Web Audio API 实时程序化氛围音乐引擎
 * - 零外链音频资源，离线瞬时播放
 * - 3 首独立自由情绪乐章，平滑交叉淡入淡出，杜绝爆音
 * - 实时输出 FFT 频谱并将平滑低频能量同步至 scrollStore.audioEnergy
 */
export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;

  private activeTrack: ActiveTrackHandle | null = null;
  private trackIndex = 0;
  private volume = 0.65;
  private playing = false;
  private disposed = false;
  private sessionId = 0;

  private freqBuffer: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));
  private smoothedEnergy = 0;
  private energyRafId: number | null = null;

  public get isPlaying(): boolean {
    return this.playing;
  }

  public get isDisposed(): boolean {
    return this.disposed;
  }

  public get currentTrackIndex(): number {
    return this.trackIndex;
  }

  public get currentVolume(): number {
    return this.volume;
  }

  /**
   * 预解锁 AudioContext（适合绑定到首次用户交互事件）
   */
  public unlock(): void {
    if (this.disposed) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended' && !this.playing) {
      // 仅尝试唤醒但不触发声音输出
      void ctx.resume().then(() => {
        if (!this.playing && this.ctx && this.ctx.state === 'running') {
          void this.ctx.suspend();
        }
      }).catch(() => {
        // 忽略自动播放策略未就绪时的异常
      });
    }
  }

  public async play(): Promise<void> {
    if (this.disposed) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.sessionId += 1;
    const currentSession = this.sessionId;
    this.playing = true;
    scrollStore.isAudioPlaying = true;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      this.playing = false;
      scrollStore.isAudioPlaying = false;
      return;
    }

    if (this.disposed || currentSession !== this.sessionId) return;

    if (!this.activeTrack || this.activeTrack.disposed) {
      this.activeTrack = this.spawnTrack(this.trackIndex, 0.85);
    }

    const now = ctx.currentTime;
    const targetGain = this.mapVolumeToGain(this.volume);
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.55);

    this.startEnergyLoop();
  }

  public pause(): void {
    if (this.disposed || !this.playing) return;
    this.sessionId += 1;
    const currentSession = this.sessionId;
    this.playing = false;
    scrollStore.isAudioPlaying = false;

    const ctx = this.ctx;
    const masterGain = this.masterGain;
    const trackToStop = this.activeTrack;
    this.activeTrack = null;

    if (ctx && masterGain) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);

      if (trackToStop) {
        this.teardownTrack(trackToStop, 0.36);
      }

      window.setTimeout(() => {
        if (this.disposed || currentSession !== this.sessionId || this.playing) return;
        if (this.ctx && this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
      }, 460);
    } else if (trackToStop) {
      this.teardownTrack(trackToStop, 0);
    }
  }

  public async toggle(): Promise<boolean> {
    if (this.playing) {
      this.pause();
      return false;
    }
    await this.play();
    return this.playing;
  }

  public setVolume(nextVolume: number): void {
    this.volume = clamp(nextVolume, 0, 1);
    if (!this.ctx || !this.masterGain || !this.playing) return;
    const now = this.ctx.currentTime;
    const targetGain = this.mapVolumeToGain(this.volume);
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.06);
  }

  public setTrack(index: number): void {
    const normalized = ((index % TRACK_COUNT) + TRACK_COUNT) % TRACK_COUNT;
    if (normalized === this.trackIndex && this.activeTrack && !this.activeTrack.disposed) {
      return;
    }
    this.trackIndex = normalized;

    if (!this.playing || !this.ctx) return;

    const previous = this.activeTrack;
    this.activeTrack = this.spawnTrack(this.trackIndex, 0.8);
    if (previous) {
      this.teardownTrack(previous, 0.55);
    }
  }

  public getFrequencyData(target: Uint8Array): void {
    if (!this.analyser || !this.playing || !this.ctx || this.ctx.state !== 'running') {
      target.fill(0);
      return;
    }
    if (this.freqBuffer.length !== this.analyser.frequencyBinCount) {
      this.freqBuffer = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    }
    this.analyser.getByteFrequencyData(this.freqBuffer);
    const copyLen = Math.min(target.length, this.freqBuffer.length);
    for (let i = 0; i < copyLen; i += 1) {
      target[i] = this.freqBuffer[i];
    }
    if (copyLen < target.length) {
      target.fill(0, copyLen);
    }
  }

  public getEnergy(): number {
    return this.smoothedEnergy;
  }

  public dispose(): void {
    this.disposed = true;
    this.playing = false;
    scrollStore.isAudioPlaying = false;
    scrollStore.audioEnergy = 0;
    this.smoothedEnergy = 0;

    if (this.energyRafId !== null) {
      window.cancelAnimationFrame(this.energyRafId);
      this.energyRafId = null;
    }

    if (this.activeTrack) {
      this.teardownTrack(this.activeTrack, 0);
      this.activeTrack = null;
    }

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.dryBus = null;
    this.wetBus = null;
    this.analyser = null;
    this.pinkNoiseBuffer = null;
  }

  private mapVolumeToGain(v: number): number {
    // 感知更自然的对数型曲线，兼顾柔和底噪与饱满听感
    return clamp(v * v * 0.55, 0.0001, 0.6);
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = getAudioContextConstructor();
    if (!Ctor) return null;

    const ctx = new Ctor();
    const dryBus = ctx.createGain();
    dryBus.gain.value = 0.86;

    const wetBus = ctx.createGain();
    wetBus.gain.value = 0.52;

    // 立体声交叉反馈延迟网络（营造北欧极光冰谷般的深空声场）
    const delayL = ctx.createDelay(1.5);
    const delayR = ctx.createDelay(1.5);
    delayL.delayTime.value = 0.39;
    delayR.delayTime.value = 0.58;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.38;
    fbR.gain.value = 0.36;

    const dampL = ctx.createBiquadFilter();
    const dampR = ctx.createBiquadFilter();
    dampL.type = 'lowpass';
    dampR.type = 'lowpass';
    dampL.frequency.value = 2100;
    dampR.frequency.value = 1850;

    const merger = ctx.createChannelMerger(2);
    const wetOut = ctx.createGain();
    wetOut.gain.value = 0.64;

    wetBus.connect(delayL);
    wetBus.connect(delayR);

    delayL.connect(dampL);
    delayR.connect(dampR);

    dampL.connect(fbL);
    dampR.connect(fbR);

    // 交叉反馈营造宽阔立体声漂浮感
    fbL.connect(delayR);
    fbR.connect(delayL);

    dampL.connect(merger, 0, 0);
    dampR.connect(merger, 0, 1);
    merger.connect(wetOut);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.25;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;

    dryBus.connect(compressor);
    wetOut.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    this.ctx = ctx;
    this.dryBus = dryBus;
    this.wetBus = wetBus;
    this.masterGain = masterGain;
    this.analyser = analyser;
    this.freqBuffer = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    this.pinkNoiseBuffer = this.createPinkNoiseBuffer(ctx, 5);

    return ctx;
  }

  /**
   * 预生成 5 秒无缝循环立体声粉红噪声缓冲（Paul Kellet 算法）
   */
  private createPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const output = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;

      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
        b6 = white * 0.115926;
      }

      // 首尾 0.08s 轻微交叉淡化确保循环无缝无咔嗒声
      const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.08), Math.floor(length / 4));
      for (let i = 0; i < fadeSamples; i += 1) {
        const ratio = i / fadeSamples;
        output[i] = output[i] * ratio + output[length - fadeSamples + i] * (1 - ratio);
      }
    }
    return buffer;
  }

  private spawnTrack(index: number, fadeInSec: number): ActiveTrackHandle {
    const ctx = this.ctx!;
    const bus = ctx.createGain();
    const now = ctx.currentTime;
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(1, now + fadeInSec);

    bus.connect(this.dryBus!);
    bus.connect(this.wetBus!);

    const handle: ActiveTrackHandle = {
      bus,
      oscillators: [],
      bufferSources: [],
      nodes: [bus],
      timers: [],
      disposed: false,
    };

    if (index === 0) {
      this.buildAuroraDrift(ctx, handle);
    } else if (index === 1) {
      this.buildDawnHorizon(ctx, handle);
    } else {
      this.buildSolarWind(ctx, handle);
    }

    return handle;
  }

  /**
   * 乐章 0：Aurora Drift（D 大调九和弦五声音阶，64 BPM）
   * 空灵柔和正弦/三角波 Pad 慢速包络 + 周期性随机五声音阶星铃泛音 + 立体声延迟
   */
  private buildAuroraDrift(ctx: AudioContext, handle: ActiveTrackHandle): void {
    const now = ctx.currentTime;

    // 柔和低通滤波器 + 极慢呼吸 LFO
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(860, now);
    padFilter.Q.setValueAtTime(1.1, now);

    const padMix = ctx.createGain();
    padMix.gain.setValueAtTime(0.42, now);
    padFilter.connect(padMix);
    padMix.connect(handle.bus);
    handle.nodes.push(padFilter, padMix);

    const filterLfo = ctx.createOscillator();
    const filterLfoDepth = ctx.createGain();
    filterLfo.type = 'sine';
    filterLfo.frequency.setValueAtTime(0.065, now);
    filterLfoDepth.gain.setValueAtTime(360, now);
    filterLfo.connect(filterLfoDepth);
    filterLfoDepth.connect(padFilter.frequency);
    filterLfo.start(now);
    handle.oscillators.push(filterLfo);
    handle.nodes.push(filterLfoDepth);

    // Dmaj9 铺底和弦：D2(微弱托底), D3, A3, E4, F#4, A4
    const padVoices: Array<{ freq: number; type: OscillatorType; detune: number; gain: number }> = [
      { freq: 73.42, type: 'sine', detune: 0, gain: 0.28 },
      { freq: 146.83, type: 'sine', detune: -4, gain: 0.24 },
      { freq: 146.83, type: 'triangle', detune: 4, gain: 0.12 },
      { freq: 220.0, type: 'sine', detune: -3, gain: 0.18 },
      { freq: 329.63, type: 'triangle', detune: 5, gain: 0.11 },
      { freq: 369.99, type: 'sine', detune: -5, gain: 0.12 },
      { freq: 440.0, type: 'sine', detune: 3, gain: 0.08 },
    ];

    padVoices.forEach((voice, idx) => {
      const osc = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      osc.type = voice.type;
      osc.frequency.setValueAtTime(voice.freq, now);
      osc.detune.setValueAtTime(voice.detune, now);

      // 错开微弱慢速振幅呼吸 LFO
      const ampLfo = ctx.createOscillator();
      const ampDepth = ctx.createGain();
      ampLfo.type = 'sine';
      ampLfo.frequency.setValueAtTime(0.045 + idx * 0.011, now);
      ampDepth.gain.setValueAtTime(voice.gain * 0.28, now);

      voiceGain.gain.setValueAtTime(voice.gain, now);
      ampLfo.connect(ampDepth);
      ampDepth.connect(voiceGain.gain);

      osc.connect(voiceGain);
      voiceGain.connect(padFilter);

      osc.start(now);
      ampLfo.start(now);
      handle.oscillators.push(osc, ampLfo);
      handle.nodes.push(voiceGain, ampDepth);
    });

    // D 大调五声音阶星铃泛音池：D5, E5, F#5, A5, B5, D6, E6
    const chimeScale = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51];

    const triggerChime = (freq: number, delayOffset = 0, intensity = 1) => {
      if (handle.disposed || !this.ctx || !this.wetBus) return;
      const t = ctx.currentTime + delayOffset;

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const env = ctx.createGain();
      const overtoneGain = ctx.createGain();
      const panner = ctx.createStereoPanner();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, t);
      overtoneGain.gain.setValueAtTime(0.14, t);

      panner.pan.setValueAtTime((Math.random() - 0.5) * 1.2, t);

      const peak = 0.075 * intensity;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.035);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 3.4);

      osc.connect(env);
      overtone.connect(overtoneGain);
      overtoneGain.connect(env);
      env.connect(panner);
      panner.connect(handle.bus);
      panner.connect(this.wetBus);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 3.55);
      overtone.stop(t + 3.55);
    };

    // 开场轻盈敲响一对星铃，立即带来辨识度
    triggerChime(587.33, 0.25, 0.85);
    triggerChime(880.0, 0.72, 0.7);

    const scheduleNextChime = () => {
      if (handle.disposed) return;
      const delayMs = 1450 + Math.random() * 1650;
      const timer = window.setTimeout(() => {
        if (handle.disposed) return;
        const primary = chimeScale[Math.floor(Math.random() * chimeScale.length)];
        triggerChime(primary, 0, 0.75 + Math.random() * 0.35);

        // 35% 概率叠加一拍轻盈五度/三度星光回响
        if (Math.random() < 0.38) {
          const second = chimeScale[Math.floor(Math.random() * chimeScale.length)];
          triggerChime(second, 0.42, 0.52);
        }
        scheduleNextChime();
      }, delayMs);
      handle.timers.push(timer);
    };

    scheduleNextChime();
  }

  /**
   * 乐章 1：Dawn Horizon（F 大调七和弦，72 BPM）
   * 温暖低通滤波锯齿/三角波合唱铺底 + 柔和 72BPM 心跳脉冲低音 + 破晓温暖点音
   */
  private buildDawnHorizon(ctx: AudioContext, handle: ActiveTrackHandle): void {
    const now = ctx.currentTime;

    const chorusFilter = ctx.createBiquadFilter();
    chorusFilter.type = 'lowpass';
    chorusFilter.frequency.setValueAtTime(640, now);
    chorusFilter.Q.setValueAtTime(0.95, now);

    const padMix = ctx.createGain();
    padMix.gain.setValueAtTime(0.38, now);
    chorusFilter.connect(padMix);
    padMix.connect(handle.bus);
    handle.nodes.push(chorusFilter, padMix);

    const sweepLfo = ctx.createOscillator();
    const sweepDepth = ctx.createGain();
    sweepLfo.type = 'sine';
    sweepLfo.frequency.setValueAtTime(0.052, now);
    sweepDepth.gain.setValueAtTime(290, now);
    sweepLfo.connect(sweepDepth);
    sweepDepth.connect(chorusFilter.frequency);
    sweepLfo.start(now);
    handle.oscillators.push(sweepLfo);
    handle.nodes.push(sweepDepth);

    // Fmaj7 温暖合唱铺底：F2, C3, E3, A3, C4, G4
    const chordVoices: Array<{ freq: number; type: OscillatorType; detune: number; gain: number; pan: number }> = [
      { freq: 87.31, type: 'triangle', detune: -3, gain: 0.24, pan: -0.2 },
      { freq: 130.81, type: 'sawtooth', detune: 6, gain: 0.085, pan: 0.35 },
      { freq: 130.81, type: 'triangle', detune: -6, gain: 0.16, pan: -0.35 },
      { freq: 164.81, type: 'sawtooth', detune: 5, gain: 0.075, pan: -0.45 },
      { freq: 220.0, type: 'triangle', detune: -4, gain: 0.15, pan: 0.4 },
      { freq: 261.63, type: 'sine', detune: 4, gain: 0.13, pan: -0.15 },
      { freq: 392.0, type: 'sine', detune: -5, gain: 0.075, pan: 0.25 },
    ];

    chordVoices.forEach((voice) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const panner = ctx.createStereoPanner();
      osc.type = voice.type;
      osc.frequency.setValueAtTime(voice.freq, now);
      osc.detune.setValueAtTime(voice.detune, now);
      gain.gain.setValueAtTime(voice.gain, now);
      panner.pan.setValueAtTime(voice.pan, now);

      osc.connect(gain);
      gain.connect(panner);
      panner.connect(chorusFilter);
      osc.start(now);

      handle.oscillators.push(osc);
      handle.nodes.push(gain, panner);
    });

    // 72 BPM 心跳低音脉冲（一拍 = 833.33ms，每 2 拍形成温暖双脉动）
    const beatMs = (60 / 72) * 1000;
    let step = 0;
    const warmNotes = [440.0, 523.25, 659.25, 698.46, 783.99]; // A4, C5, E5, F5, G5

    const triggerHeartbeatBass = (offsetSec: number, peakGain: number, startFreq: number) => {
      if (handle.disposed) return;
      const t = ctx.currentTime + offsetSec;
      const osc = ctx.createOscillator();
      const subFilter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(43.65, t + 0.34); // 落回 F1

      subFilter.type = 'lowpass';
      subFilter.frequency.setValueAtTime(160, t);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peakGain, t + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);

      osc.connect(subFilter);
      subFilter.connect(env);
      env.connect(handle.bus);

      osc.start(t);
      osc.stop(t + 0.62);
    };

    const triggerWarmBell = (freq: number) => {
      if (handle.disposed || !this.wetBus) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      const panner = ctx.createStereoPanner();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, t);
      filter.frequency.exponentialRampToValueAtTime(480, t + 2.4);

      panner.pan.setValueAtTime((Math.random() - 0.5) * 0.85, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.068, t + 0.06);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);

      osc.connect(filter);
      filter.connect(env);
      env.connect(panner);
      panner.connect(handle.bus);
      panner.connect(this.wetBus);

      osc.start(t);
      osc.stop(t + 2.75);
    };

    const pulseTick = () => {
      if (handle.disposed) return;
      if (step % 2 === 0) {
        // 心跳主脉动 + 副脉动
        triggerHeartbeatBass(0, 0.34, 87.31);
        triggerHeartbeatBass(0.28, 0.2, 65.41);
      }
      if (step % 4 === 2) {
        const note = warmNotes[(step / 4) % warmNotes.length | 0];
        triggerWarmBell(note);
      }
      step += 1;
    };

    pulseTick();
    const intervalId = window.setInterval(pulseTick, beatMs);
    handle.timers.push(intervalId);
  }

  /**
   * 乐章 2：Solar Wind（A 小调十一和弦，58 BPM）
   * 程序化粉红噪声 LFO 扫频海风/太阳风 + 宏大深空长音和声
   */
  private buildSolarWind(ctx: AudioContext, handle: ActiveTrackHandle): void {
    const now = ctx.currentTime;

    // 1. 深空粉红噪声扫频海风层
    if (this.pinkNoiseBuffer) {
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.pinkNoiseBuffer;
      noiseSrc.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(95, now);

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.setValueAtTime(620, now);
      windFilter.Q.setValueAtTime(2.1, now);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.32, now);

      const windPanner = ctx.createStereoPanner();
      windPanner.pan.setValueAtTime(0, now);

      // 双慢速 LFO 交织模拟自然变幻的旷野风浪
      const windLfo1 = ctx.createOscillator();
      const windLfo1Gain = ctx.createGain();
      windLfo1.type = 'sine';
      windLfo1.frequency.setValueAtTime(0.058, now);
      windLfo1Gain.gain.setValueAtTime(420, now);
      windLfo1.connect(windLfo1Gain);
      windLfo1Gain.connect(windFilter.frequency);

      const windLfo2 = ctx.createOscillator();
      const windLfo2Gain = ctx.createGain();
      windLfo2.type = 'sine';
      windLfo2.frequency.setValueAtTime(0.115, now);
      windLfo2Gain.gain.setValueAtTime(160, now);
      windLfo2.connect(windLfo2Gain);
      windLfo2Gain.connect(windFilter.frequency);

      const panLfo = ctx.createOscillator();
      const panLfoGain = ctx.createGain();
      panLfo.type = 'sine';
      panLfo.frequency.setValueAtTime(0.042, now);
      panLfoGain.gain.setValueAtTime(0.55, now);
      panLfo.connect(panLfoGain);
      panLfoGain.connect(windPanner.pan);

      noiseSrc.connect(hp);
      hp.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(windPanner);
      windPanner.connect(handle.bus);

      noiseSrc.start(now);
      windLfo1.start(now);
      windLfo2.start(now);
      panLfo.start(now);

      handle.bufferSources.push(noiseSrc);
      handle.oscillators.push(windLfo1, windLfo2, panLfo);
      handle.nodes.push(hp, windFilter, windGain, windPanner, windLfo1Gain, windLfo2Gain, panLfoGain);
    }

    // 2. Am11 宏大长音和声：A1, A2, E3, G3, B3, D4, E4
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(760, now);
    droneFilter.Q.setValueAtTime(0.85, now);

    const droneMix = ctx.createGain();
    droneMix.gain.setValueAtTime(0.4, now);
    droneFilter.connect(droneMix);
    droneMix.connect(handle.bus);
    handle.nodes.push(droneFilter, droneMix);

    const am11Voices: Array<{ freq: number; type: OscillatorType; detune: number; gain: number }> = [
      { freq: 55.0, type: 'sine', detune: 0, gain: 0.3 },
      { freq: 110.0, type: 'triangle', detune: -5, gain: 0.2 },
      { freq: 110.0, type: 'sawtooth', detune: 6, gain: 0.07 },
      { freq: 164.81, type: 'sine', detune: 3, gain: 0.16 },
      { freq: 196.0, type: 'triangle', detune: -4, gain: 0.11 },
      { freq: 246.94, type: 'sine', detune: 5, gain: 0.1 },
      { freq: 293.66, type: 'sine', detune: -3, gain: 0.11 },
      { freq: 329.63, type: 'triangle', detune: 4, gain: 0.075 },
    ];

    am11Voices.forEach((v, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = v.type;
      osc.frequency.setValueAtTime(v.freq, now);
      osc.detune.setValueAtTime(v.detune, now);
      gain.gain.setValueAtTime(v.gain, now);

      const breatheLfo = ctx.createOscillator();
      const breatheDepth = ctx.createGain();
      breatheLfo.type = 'sine';
      breatheLfo.frequency.setValueAtTime(0.032 + idx * 0.008, now);
      breatheDepth.gain.setValueAtTime(v.gain * 0.32, now);
      breatheLfo.connect(breatheDepth);
      breatheDepth.connect(gain.gain);

      osc.connect(gain);
      gain.connect(droneFilter);

      osc.start(now);
      breatheLfo.start(now);
      handle.oscillators.push(osc, breatheLfo);
      handle.nodes.push(gain, breatheDepth);
    });

    // 3. 远方宏大长鸣泛音（每隔 4.2s ~ 6.8s 缓入缓出）
    const cosmicSwellNotes = [440.0, 493.88, 587.33, 659.25, 783.99];
    const scheduleSwell = () => {
      if (handle.disposed) return;
      const delayMs = 3800 + Math.random() * 2800;
      const timer = window.setTimeout(() => {
        if (handle.disposed || !this.wetBus) return;
        const t = ctx.currentTime;
        const freq = cosmicSwellNotes[Math.floor(Math.random() * cosmicSwellNotes.length)];
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        const panner = ctx.createStereoPanner();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        panner.pan.setValueAtTime((Math.random() - 0.5) * 1.1, t);

        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.055, t + 1.15);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 5.2);

        osc.connect(env);
        env.connect(panner);
        panner.connect(handle.bus);
        panner.connect(this.wetBus);

        osc.start(t);
        osc.stop(t + 5.4);
        scheduleSwell();
      }, delayMs);
      handle.timers.push(timer);
    };

    scheduleSwell();
  }

  private teardownTrack(handle: ActiveTrackHandle, fadeOutSec: number): void {
    if (handle.disposed) return;
    handle.disposed = true;

    handle.timers.forEach((id) => {
      window.clearTimeout(id);
      window.clearInterval(id);
    });
    handle.timers = [];

    const cleanupNow = () => {
      handle.oscillators.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // 忽略已停止节点
        }
      });
      handle.bufferSources.forEach((src) => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // 忽略已停止节点
        }
      });
      handle.nodes.forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // 忽略已断开节点
        }
      });
      handle.oscillators = [];
      handle.bufferSources = [];
      handle.nodes = [];
    };

    if (fadeOutSec > 0 && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        handle.bus.gain.cancelScheduledValues(now);
        handle.bus.gain.setValueAtTime(Math.max(0.0001, handle.bus.gain.value), now);
        handle.bus.gain.linearRampToValueAtTime(0.0001, now + fadeOutSec);
      } catch {
        // 忽略上下文已关闭
      }
      window.setTimeout(cleanupNow, Math.ceil((fadeOutSec + 0.08) * 1000));
    } else {
      cleanupNow();
    }
  }

  private startEnergyLoop(): void {
    if (this.energyRafId !== null) return;

    const tick = () => {
      if (this.disposed) {
        this.energyRafId = null;
        return;
      }

      if (this.playing && this.analyser && this.ctx && this.ctx.state === 'running') {
        this.analyser.getByteFrequencyData(this.freqBuffer);
        // 聚焦低频与温暖中低频段（前 22 bins）计算共振能量
        let weightedSum = 0;
        let weightTotal = 0;
        const binLimit = Math.min(22, this.freqBuffer.length);
        for (let i = 0; i < binLimit; i += 1) {
          const weight = 1.4 - (i / binLimit) * 0.7;
          weightedSum += (this.freqBuffer[i] / 255) * weight;
          weightTotal += weight;
        }
        const rawEnergy = weightTotal > 0 ? weightedSum / weightTotal : 0;
        const boosted = clamp(rawEnergy * 1.45, 0, 1);
        this.smoothedEnergy += (boosted - this.smoothedEnergy) * 0.14;
        scrollStore.audioEnergy = this.smoothedEnergy;
        this.energyRafId = window.requestAnimationFrame(tick);
      } else {
        // 暂停时优雅衰减能量至 0 后自动停止循环
        this.smoothedEnergy *= 0.88;
        if (this.smoothedEnergy < 0.004) {
          this.smoothedEnergy = 0;
          scrollStore.audioEnergy = 0;
          this.energyRafId = null;
          return;
        }
        scrollStore.audioEnergy = this.smoothedEnergy;
        this.energyRafId = window.requestAnimationFrame(tick);
      }
    };

    this.energyRafId = window.requestAnimationFrame(tick);
  }
}
