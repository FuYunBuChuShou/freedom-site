import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientAudioEngine } from '../audio/AmbientAudioEngine';
import { siteConfig } from '../config/site';
import type { AmbientTrackMeta } from '../types/site';
import { scrollStore } from '../utils/scrollStore';

export interface AudioContextValue {
  isPlaying: boolean;
  togglePlay: () => void;
  trackIndex: number;
  setTrackIndex: (index: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  volume: number;
  setVolume: (volume: number) => void;
  currentTrack: AmbientTrackMeta;
  getFrequencyData: (target: Uint8Array) => void;
}

const AudioContextReact = createContext<AudioContextValue | null>(null);

const TRACKS = siteConfig.playground.tracks;

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const engineRef = useRef<AmbientAudioEngine | null>(null);
  const trackIndexRef = useRef(0);
  const volumeRef = useRef(0.65);

  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndexState] = useState(0);
  const [volume, setVolumeState] = useState(0.65);

  const getEngine = useCallback((): AmbientAudioEngine => {
    if (!engineRef.current || engineRef.current.isDisposed) {
      const fresh = new AmbientAudioEngine();
      fresh.setTrack(trackIndexRef.current);
      fresh.setVolume(volumeRef.current);
      engineRef.current = fresh;
    }
    return engineRef.current;
  }, []);

  // 同步播放状态到全局实时总线
  useEffect(() => {
    scrollStore.isAudioPlaying = isPlaying;
  }, [isPlaying]);

  // 首次用户交互时静默解锁 Web AudioContext，并在卸载时安全释放（兼容 React 19 StrictMode）
  useEffect(() => {
    const engine = getEngine();

    const unlockOnce = () => {
      engine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
    };

    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    window.addEventListener('touchstart', unlockOnce, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
      engine.dispose();
      if (engineRef.current === engine) {
        engineRef.current = null;
      }
      setIsPlaying(false);
    };
  }, [getEngine]);

  const togglePlay = useCallback(() => {
    const engine = getEngine();
    if (engine.isPlaying) {
      engine.pause();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      void engine.play().then(() => {
        setIsPlaying(engine.isPlaying);
      });
    }
  }, [getEngine]);

  const setTrackIndex = useCallback(
    (index: number) => {
      const count = Math.max(1, TRACKS.length);
      const normalized = ((index % count) + count) % count;
      trackIndexRef.current = normalized;
      setTrackIndexState(normalized);
      getEngine().setTrack(normalized);
    },
    [getEngine]
  );

  const nextTrack = useCallback(() => {
    const count = Math.max(1, TRACKS.length);
    setTrackIndexState((prev) => {
      const next = (prev + 1) % count;
      trackIndexRef.current = next;
      getEngine().setTrack(next);
      return next;
    });
  }, [getEngine]);

  const prevTrack = useCallback(() => {
    const count = Math.max(1, TRACKS.length);
    setTrackIndexState((prev) => {
      const next = (prev - 1 + count) % count;
      trackIndexRef.current = next;
      getEngine().setTrack(next);
      return next;
    });
  }, [getEngine]);

  const setVolume = useCallback(
    (nextVolume: number) => {
      const clamped = Math.min(1, Math.max(0, nextVolume));
      volumeRef.current = clamped;
      setVolumeState(clamped);
      getEngine().setVolume(clamped);
    },
    [getEngine]
  );

  const getFrequencyData = useCallback((target: Uint8Array) => {
    const engine = engineRef.current;
    if (!engine || engine.isDisposed) {
      target.fill(0);
      return;
    }
    engine.getFrequencyData(target);
  }, []);

  const currentTrack = TRACKS[trackIndex] ?? TRACKS[0];

  const value = useMemo<AudioContextValue>(
    () => ({
      isPlaying,
      togglePlay,
      trackIndex,
      setTrackIndex,
      nextTrack,
      prevTrack,
      volume,
      setVolume,
      currentTrack,
      getFrequencyData,
    }),
    [
      isPlaying,
      togglePlay,
      trackIndex,
      setTrackIndex,
      nextTrack,
      prevTrack,
      volume,
      setVolume,
      currentTrack,
      getFrequencyData,
    ]
  );

  return <AudioContextReact.Provider value={value}>{children}</AudioContextReact.Provider>;
};

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContextReact);
  if (!ctx) {
    throw new Error('useAudio must be used inside AudioProvider');
  }
  return ctx;
}
