import React, { useState } from 'react';
import { Volume2, VolumeX, Play, Pause, Music, ChevronDown } from 'lucide-react';
import { useMusic, MUSIC_THEMES, type MusicTheme } from '../context/MusicContext';

const WaveformBars: React.FC<{ isPlaying: boolean }> = ({ isPlaying }) => (
  <div className="flex items-end gap-[3px] h-5">
    {[1, 2, 3, 4, 5].map((i) => (
      <div
        key={i}
        className="w-[3px] rounded-full bg-blue-400 origin-bottom"
        style={{
          height: isPlaying ? `${30 + Math.random() * 70}%` : '20%',
          animation: isPlaying ? `waveBar ${0.4 + i * 0.1}s ease-in-out infinite alternate` : 'none',
          animationDelay: `${i * 0.07}s`,
          transition: 'height 0.2s ease',
        }}
      />
    ))}
  </div>
);

const MusicControlPanel: React.FC = () => {
  const { 
    volume, setVolume, musicTheme, setMusicTheme, 
    isPlaying, togglePlay, mood, loading,
    isGenerating, generateThemeTracks, hasGeneratedTheme 
  } = useMusic();
  const [expanded, setExpanded] = useState(false);

  const themes = Object.entries(MUSIC_THEMES) as [MusicTheme, (typeof MUSIC_THEMES)[MusicTheme]][];

  return (
    <div className="relative">
      {/* Trigger button */}
      <button
        onClick={() => setExpanded((e) => !e)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200 text-sm font-mono ${
          expanded
            ? 'bg-blue-500/20 border-blue-500/60 text-blue-300'
            : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-white'
        }`}
      >
        <Music size={14} />
        <span className="hidden sm:inline max-w-[100px] truncate text-xs">
          {isGenerating ? 'Generating...' : loading ? 'Loading...' : mood || 'Music'}
        </span>
        <WaveformBars isPlaying={isPlaying && !loading} />
        <ChevronDown
          size={12}
          className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {/* Control Panel Dropdown */}
      {expanded && (
        <div className="absolute right-0 top-14 w-72 z-50">
          {/* Arrow */}
          <div className="absolute -top-2 right-4 w-3 h-3 bg-zinc-800 border-l border-t border-zinc-700 rotate-45" />
          <div className="bg-zinc-900/95 border border-zinc-700 rounded-2xl p-5 backdrop-blur-xl shadow-2xl">

            {/* Now Playing */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">Now Playing</p>
                <p className="text-white text-sm font-semibold mt-0.5 truncate max-w-[160px]">
                  {isGenerating ? (
                    <span className="animate-pulse text-blue-400 text-xs">Generating AI Tracks...</span>
                  ) : loading ? (
                    <span className="animate-pulse text-zinc-400">Loading...</span>
                  ) : mood || 'Ready'}
                </p>
              </div>
              <button
                onClick={togglePlay}
                className="w-10 h-10 rounded-full bg-zinc-800 hover:bg-blue-500/30 border border-zinc-600 hover:border-blue-400 flex items-center justify-center transition-all duration-200 text-white"
              >
                {isPlaying ? <Pause size={16} /> : <Play size={16} />}
              </button>
            </div>

            {/* Volume Control */}
            <div className="mb-5">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono">Volume</span>
                <span className="text-xs text-zinc-400 font-mono">{Math.round(volume * 100)}%</span>
              </div>
              <div className="flex items-center gap-3">
                <VolumeX size={14} className="text-zinc-600 flex-shrink-0" />
                <div className="relative flex-1 h-2 bg-zinc-800 rounded-full cursor-pointer group">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={volume}
                    onChange={(e) => setVolume(parseFloat(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  />
                  {/* Track fill */}
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full pointer-events-none"
                    style={{ width: `${volume * 100}%` }}
                  />
                  {/* Thumb */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-white rounded-full shadow-lg border-2 border-blue-400 pointer-events-none"
                    style={{ left: `calc(${volume * 100}% - 7px)` }}
                  />
                </div>
                <Volume2 size={14} className="text-zinc-400 flex-shrink-0" />
              </div>
            </div>

            {/* Theme Selector */}
            <div>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono mb-2">Music Theme</p>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {themes.map(([key, theme]) => (
                  <button
                    key={key}
                    onClick={() => setMusicTheme(key)}
                    className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all duration-200 relative ${
                      musicTheme === key
                        ? 'bg-blue-500/20 border-blue-500/60 text-white'
                        : 'bg-zinc-800/60 border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    <span className="text-lg mb-1">{theme.emoji}</span>
                    <span className="text-xs font-bold flex items-center justify-between w-full">
                      {theme.name}
                      {hasGeneratedTheme(key) && <span className="text-[10px] text-green-400">✅</span>}
                    </span>
                    <span className="text-[10px] text-zinc-500 leading-tight mt-0.5">{theme.description}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Action */}
            <div className="mt-4">
              <button
                onClick={() => generateThemeTracks(musicTheme)}
                disabled={isGenerating}
                className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  isGenerating 
                    ? 'bg-blue-600/50 text-blue-300 cursor-not-allowed' 
                    : hasGeneratedTheme(musicTheme) 
                      ? 'bg-green-500/10 text-green-400 border border-green-500/30 hover:bg-green-500/20'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                }`}
              >
                {isGenerating ? (
                  <span className="animate-pulse">✨ Generating Sequence...</span>
                ) : hasGeneratedTheme(musicTheme) ? (
                  <><span>🔄 Regenerate AI Tracks</span></>
                ) : (
                  <>✨ Generate Custom Flow</>
                )}
              </button>
            </div>

            <p className="text-[10px] text-zinc-700 font-mono text-center mt-4">
              WUBBLE AI // ADAPTIVE SOUNDTRACK
            </p>
          </div>
        </div>
      )}

      <style>{`
        @keyframes waveBar {
          from { transform: scaleY(0.3); }
          to { transform: scaleY(1); }
        }
      `}</style>
    </div>
  );
};

export default MusicControlPanel;
