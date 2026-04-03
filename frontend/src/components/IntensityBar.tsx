import React from 'react';
import { useMusic } from '../context/MusicContext';

const IntensityBar: React.FC = () => {
  const { intensity, mood, loading, isPlaying } = useMusic();

  const getColor = () => {
    if (intensity < 30) return { bar: 'from-blue-600 to-blue-400', glow: 'rgba(96,165,250,0.4)' };
    if (intensity < 60) return { bar: 'from-yellow-500 to-yellow-300', glow: 'rgba(250,204,21,0.4)' };
    if (intensity < 80) return { bar: 'from-orange-500 to-orange-300', glow: 'rgba(249,115,22,0.4)' };
    return { bar: 'from-red-600 to-red-400', glow: 'rgba(239,68,68,0.4)' };
  };

  const { bar, glow } = getColor();

  return (
    <div className="flex items-center gap-4">
      {/* Equalizer bars */}
      <div className="flex items-end gap-[2px] h-4">
        {[0.4, 0.7, 1, 0.8, 0.5, 0.9, 0.6].map((h, i) => (
          <div
            key={i}
            className={`w-[3px] rounded-full bg-gradient-to-t ${bar} origin-bottom`}
            style={{
              height: isPlaying ? `${(intensity / 100) * h * 100}%` : '20%',
              transition: 'height 0.4s ease',
              minHeight: 3,
            }}
          />
        ))}
      </div>

      {/* Intensity track */}
      <div className="w-32 hidden sm:block">
        <div className="flex justify-between items-center mb-1">
          <span className="text-[9px] font-mono text-zinc-600 uppercase tracking-widest">Intensity</span>
          <span className={`text-[9px] font-mono ${loading ? 'animate-pulse text-zinc-500' : 'text-zinc-400'}`}>
            {loading ? '...' : mood}
          </span>
        </div>
        <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${bar} transition-all duration-500`}
            style={{
              width: `${intensity}%`,
              boxShadow: `0 0 6px ${glow}`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default IntensityBar;
