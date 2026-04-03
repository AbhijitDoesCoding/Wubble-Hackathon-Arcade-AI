import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

export type MusicTheme = 'night' | 'nature' | 'city' | 'game';

export interface ThemeConfig {
  name: string;
  emoji: string;
  description: string;
  tracks: string[];
  labels: string[];
}

const INTENSITY_THRESHOLDS = [0, 30, 60, 80];

// 4 themes × 4 intensity tiers.
// Replace track URLs with real Wubble AI responses in production.
export const MUSIC_THEMES: Record<MusicTheme, ThemeConfig> = {
  night: {
    name: 'Night Lofi',
    emoji: '🌙',
    description: 'Late night calm beats',
    tracks: [
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    ],
    labels: ['Calm 🎵', 'Dreamy 🌙', 'Focused 🎧', 'Deep 🌊'],
  },
  nature: {
    name: 'Nature Lofi',
    emoji: '🌿',
    description: 'Rain, birds and soft piano',
    tracks: [
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
    ],
    labels: ['Peaceful 🌸', 'Flowing 🌊', 'Forest 🌲', 'Storm ⛈️'],
  },
  city: {
    name: 'City Lofi',
    emoji: '🏙️',
    description: 'Urban nights and vinyl crackle',
    tracks: [
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3',
    ],
    labels: ['Mellow 🍵', 'Street 🛺', 'Jazz Club 🎷', 'Downtown 🌃'],
  },
  game: {
    name: 'Game Lofi',
    emoji: '🎮',
    description: 'Retro-inspired lofi grooves',
    tracks: [
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3',
      'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3',
    ],
    labels: ['8-Bit Chill 🕹️', 'Pixel Rain 🌧', 'Boss Prep ⚡', 'Final Stage 💀'],
  },
};

interface MusicContextType {
  intensity: number;
  setIntensity: (val: number) => void;
  mood: string;
  loading: boolean;
  volume: number;
  setVolume: (v: number) => void;
  musicTheme: MusicTheme;
  setMusicTheme: (t: MusicTheme) => void;
  isPlaying: boolean;
  togglePlay: () => void;
  isGenerating: boolean;
  generateThemeTracks: (t: MusicTheme) => Promise<void>;
  hasGeneratedTheme: (t: MusicTheme) => boolean;
}

const MusicContext = createContext<MusicContextType | undefined>(undefined);

export const MusicProvider: React.FC<{ children: React.ReactNode; isGameActive: boolean }> = ({
  children,
  isGameActive,
}) => {
  const [intensity, setIntensity] = useState(0);
  const [mood, setMood] = useState('');
  const [loading, setLoading] = useState(false);
  const [volume, setVolumeState] = useState(0.7);
  const [musicTheme, setMusicThemeState] = useState<MusicTheme>('night');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [customTracks, setCustomTracks] = useState<Partial<Record<MusicTheme, string[]>>>({});

  // A/B crossfade: two audio elements, swap active on each track change
  const audioA = useRef<HTMLAudioElement | null>(null);
  const audioB = useRef<HTMLAudioElement | null>(null);
  const activeRef = useRef<'A' | 'B'>('A');
  const fadingRaf = useRef<number | null>(null);
  const currentTierRef = useRef<number>(-1);
  const volumeRef = useRef(0.7);
  const isPlayingRef = useRef(false);
  const musicThemeRef = useRef<MusicTheme>('night');

  useEffect(() => { volumeRef.current = volume; }, [volume]);
  useEffect(() => { musicThemeRef.current = musicTheme; }, [musicTheme]);

  const getActive = useCallback((): HTMLAudioElement | null =>
    activeRef.current === 'A' ? audioA.current : audioB.current, []);
  const getInactive = useCallback((): HTMLAudioElement | null =>
    activeRef.current === 'A' ? audioB.current : audioA.current, []);

  // Initialize audio elements once
  useEffect(() => {
    audioA.current = new Audio();
    audioA.current.loop = true;
    audioA.current.volume = 0;

    audioB.current = new Audio();
    audioB.current.loop = true;
    audioB.current.volume = 0;

    return () => {
      audioA.current?.pause();
      audioB.current?.pause();
    };
  }, []);

  const cancelFade = useCallback(() => {
    if (fadingRaf.current !== null) {
      cancelAnimationFrame(fadingRaf.current);
      fadingRaf.current = null;
    }
  }, []);

  // Smooth eased fade between two volumes over durationMs using rAF (no setInterval)
  const animateFade = useCallback((
    fromEl: HTMLAudioElement,
    toEl: HTMLAudioElement | null,
    targetVol: number,
    durationMs: number,
    onComplete?: () => void,
  ) => {
    cancelFade();
    const fromStart = fromEl.volume;
    const toStart = toEl ? toEl.volume : 0;
    const start = performance.now();

    const tick = (now: number) => {
      const raw = Math.min((now - start) / durationMs, 1);
      // Ease in-out cubic
      const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;

      fromEl.volume = Math.max(0, fromStart * (1 - t));
      if (toEl) toEl.volume = Math.max(0, Math.min(1, toStart + (targetVol - toStart) * t));

      if (raw < 1) {
        fadingRaf.current = requestAnimationFrame(tick);
      } else {
        fromEl.volume = 0;
        fromEl.pause();
        fadingRaf.current = null;
        onComplete?.();
      }
    };

    fadingRaf.current = requestAnimationFrame(tick);
  }, [cancelFade]);

  // A/B crossfade to a new track URL
  const crossfadeTo = useCallback((url: string, label: string) => {
    const active = getActive();
    const inactive = getInactive();
    if (!active || !inactive) return;

    setLoading(true);
    setMood(label);

    inactive.src = url;
    inactive.volume = 0;
    inactive.load();

    const doFade = () => {
      inactive.play()
        .then(() => {
          // Swap active reference before starting animation
          activeRef.current = activeRef.current === 'A' ? 'B' : 'A';
          animateFade(active, inactive, volumeRef.current, 1800, () => {
            setLoading(false);
          });
        })
        .catch((err) => {
          console.warn('Audio play failed:', err);
          setLoading(false);
        });
    };

    // Wait for enough data to play
    if (inactive.readyState >= 3) {
      doFade();
    } else {
      inactive.oncanplaythrough = () => {
        inactive.oncanplaythrough = null;
        doFade();
      };
    }
  }, [getActive, getInactive, animateFade]);

  const getTierIndex = (val: number) => {
    let idx = 0;
    for (let i = 0; i < INTENSITY_THRESHOLDS.length; i++) {
      if (val >= INTENSITY_THRESHOLDS[i]) idx = i;
    }
    return idx;
  };

  // Fade out active audio smoothly  
  const fadeOut = useCallback((durationMs: number, onDone?: () => void) => {
    const active = getActive();
    if (!active || active.volume === 0) { onDone?.(); return; }
    cancelFade();
    const fromVol = active.volume;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / durationMs, 1);
      if (active) active.volume = Math.max(0, fromVol * (1 - t));
      if (t < 1) {
        fadingRaf.current = requestAnimationFrame(tick);
      } else {
        active.pause();
        active.volume = 0;
        fadingRaf.current = null;
        onDone?.();
      }
    };
    fadingRaf.current = requestAnimationFrame(tick);
  }, [getActive, cancelFade]);

  // React to intensity or theme or game active state
  useEffect(() => {
    const tierIdx = getTierIndex(intensity);
    const theme = MUSIC_THEMES[musicTheme];
    const activeThemeTracks = customTracks[musicTheme] || theme.tracks;

    if (!isGameActive) {
      fadeOut(1000, () => {
        setIsPlaying(false);
        isPlayingRef.current = false;
        currentTierRef.current = -1;
      });
      return;
    }

    if (tierIdx !== currentTierRef.current) {
      currentTierRef.current = tierIdx;
      crossfadeTo(activeThemeTracks[tierIdx], theme.labels[tierIdx]);
      setIsPlaying(true);
      isPlayingRef.current = true;
    }
  }, [intensity, isGameActive, musicTheme, crossfadeTo, fadeOut, customTracks]);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    volumeRef.current = v;
    const active = getActive();
    if (active && isPlayingRef.current) {
      // Cancel any running fade before manually setting volume
      if (fadingRaf.current === null) {
        active.volume = v;
      }
    }
  }, [getActive]);

  const setMusicTheme = useCallback((t: MusicTheme) => {
    setMusicThemeState(t);
    currentTierRef.current = -1; // Force re-trigger track load on next intensity effect
  }, []);

  const togglePlay = useCallback(() => {
    const active = getActive();
    if (!active) return;
    if (isPlaying) {
      active.pause();
      setIsPlaying(false);
      isPlayingRef.current = false;
    } else {
      active.play().catch(console.warn);
      setIsPlaying(true);
      isPlayingRef.current = true;
    }
  }, [getActive, isPlaying]);

  const generateThemeTracks = useCallback(async (t: MusicTheme) => {
    setIsGenerating(true);
    try {
      const themeConfig = MUSIC_THEMES[t];
      const res = await fetch('http://localhost:5000/api/generate-theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeId: t,
          themeName: themeConfig.name,
          labels: themeConfig.labels
        })
      });
      const data = await res.json();
      if (data.success && data.tracks) {
        setCustomTracks(prev => ({ ...prev, [t]: data.tracks }));
      }
    } catch (e) {
      console.error('Failed to generate theme', e);
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const hasGeneratedTheme = useCallback((t: MusicTheme) => {
    return !!customTracks[t] && customTracks[t]!.length > 0;
  }, [customTracks]);

  return (
    <MusicContext.Provider
      value={{ 
        intensity, setIntensity, mood, loading, volume, setVolume, 
        musicTheme, setMusicTheme, isPlaying, togglePlay,
        isGenerating, generateThemeTracks, hasGeneratedTheme 
      }}
    >
      {children}
    </MusicContext.Provider>
  );
};

export const useMusic = () => {
  const context = useContext(MusicContext);
  if (!context) throw new Error('useMusic must be used within MusicProvider');
  return context;
};
