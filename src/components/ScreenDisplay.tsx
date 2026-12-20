import React, { useState, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Disc } from 'lucide-react';
import { Channel } from '../types';
import { ExploreView } from './views/ExploreView';
import { SearchView } from './views/SearchView';
import { LibraryView } from './views/LibraryView';
import { SoundView } from './views/SoundView';
import { audioPlayer } from '../utils/audioPlayerEngine';
import { Track } from '../data/musicCatalog';
import { soundEngine } from '../utils/soundEngine';

interface ScreenDisplayProps {
  isPowerOn: boolean;
  activeChannel: Channel;
}

export const ScreenDisplay: React.FC<ScreenDisplayProps> = ({ isPowerOn, activeChannel }) => {
  const [currentTrack, setCurrentTrack] = useState<Track | null>(audioPlayer.getCurrentTrack());
  const [isPlaying, setIsPlaying] = useState<boolean>(audioPlayer.getIsPlaying());
  const [currentTime, setCurrentTime] = useState<number>(audioPlayer.getCurrentTime());
  const [duration, setDuration] = useState<number>(audioPlayer.getDuration());
  const [visualizerBars, setVisualizerBars] = useState<number[]>(audioPlayer.getVisualizerBars());

  const [isDraggingSeek, setIsDraggingSeek] = useState<boolean>(false);
  const [dragValue, setDragValue] = useState<number>(0);

  useEffect(() => {
    const unsubscribe = audioPlayer.subscribe(() => {
      setCurrentTrack(audioPlayer.getCurrentTrack());
      setIsPlaying(audioPlayer.getIsPlaying());
      if (!isDraggingSeek) {
        setCurrentTime(audioPlayer.getCurrentTime());
      }
      setDuration(audioPlayer.getDuration());
      setVisualizerBars(audioPlayer.getVisualizerBars());
    });
    return unsubscribe;
  }, [isDraggingSeek]);

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setDragValue(val);
    setCurrentTime(val);
  };

  const handleSeekMouseDown = () => {
    setIsDraggingSeek(true);
    audioPlayer.setIsSeeking(true);
  };

  const handleSeekMouseUp = () => {
    audioPlayer.seek(dragValue);
    setIsDraggingSeek(false);
    audioPlayer.setIsSeeking(false);
  };

  const displayTime = isDraggingSeek ? dragValue : currentTime;

  return (
    <div
      id="rn-device-screen"
      className="relative z-10 rounded-[26px] p-3 bg-gradient-to-b from-[#17181b] to-[#050506] shadow-[inset_0_1px_2px_rgba(255,255,255,0.07),inset_0_0_0_1px_rgba(0,0,0,0.6),0_3px_8px_rgba(0,0,0,0.35)]"
    >
      <div className="relative h-[370px] rounded-[15px] overflow-hidden bg-gradient-to-br from-[#16171a] to-[#0b0c0e] shadow-[inset_0_0_40px_rgba(0,0,0,0.55)]">
        {/* CRT Scanlines Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-30 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.12)_0px,rgba(0,0,0,0.12)_1px,transparent_2px,transparent_3px)] opacity-40"
        />

        {/* Screen Bezel Vignette */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-30 shadow-[inset_0_0_60px_rgba(0,0,0,0.65)] rounded-[15px]"
        />

        {/* Glass Glare */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 h-[40%] pointer-events-none z-40 bg-gradient-to-b from-white/10 to-transparent"
        />

        {/* Power Off State */}
        {!isPowerOn ? (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-2.5 text-[#e7e7ec]/30 font-mono text-[11px] tracking-[0.3em] uppercase bg-[#0b0c0e]">
            <div>press power</div>
            <div className="text-[9px] tracking-[0.24em] text-[#e7e7ec]/20">
              or hit <span className="px-1.5 py-0.5 border border-[#e7e7ec]/30 rounded text-[#e7e7ec]/60 tracking-normal font-bold">P</span>
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 z-20 p-3 flex flex-col animate-crtOn">
            {/* Top Navigation Header */}
            <div className="flex justify-between items-center font-mono text-[10px] tracking-widest text-[#868b95] uppercase mb-1.5 flex-shrink-0 border-b border-white/5 pb-1">
              <span className="text-[#ff7a4d] font-bold">
                /{activeChannel.toLowerCase()}
              </span>
              <span className="text-[9px] text-[#868b95]">
                {currentTrack ? `${currentTrack.language}` : 'retro player'}
              </span>
            </div>

            {/* Active View */}
            <div className="flex-1 min-h-0 relative mb-1.5">
              {activeChannel === 'EXPLORE' && <ExploreView />}
              {activeChannel === 'SEARCH' && <SearchView />}
              {activeChannel === 'LIBRARY' && <LibraryView />}
              {activeChannel === 'SOUND' && <SoundView />}
            </div>

            {/* Integrated Bottom CRT Music Player Controller */}
            {currentTrack && (
              <div className="pt-1.5 border-t border-white/10 flex-shrink-0 font-mono bg-black/40 -mx-3 -mb-3 px-3 pb-2 rounded-b-[15px]">
                {/* Now Playing Title & Equalizer Spectrum */}
                <div className="flex items-center justify-between mb-1">
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="text-[10.5px] font-bold text-white truncate flex items-center gap-1">
                      <Disc size={11} className={`text-[#ff7a4d] flex-shrink-0 ${isPlaying ? 'animate-spin' : ''}`} />
                      <span className="truncate">{currentTrack.title}</span>
                    </div>
                    <div className="text-[8.5px] text-[#868b95] truncate">
                      {currentTrack.artist}
                    </div>
                  </div>

                  {/* Equalizer Spectrum Bars */}
                  <div className="flex items-end gap-[1.5px] h-3.5 flex-shrink-0 px-1">
                    {visualizerBars.map((height, idx) => (
                      <div
                        key={idx}
                        style={{ height: `${height}%` }}
                        className="w-[2px] bg-[#ff7a4d] rounded-t transition-all duration-100"
                      />
                    ))}
                  </div>
                </div>

                {/* Seek Progress Bar with Smooth Position Seeking */}
                <div className="flex items-center gap-1.5 text-[8.5px] text-[#868b95]">
                  <span>{formatTime(displayTime)}</span>
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    step={0.1}
                    value={displayTime}
                    onMouseDown={handleSeekMouseDown}
                    onTouchStart={handleSeekMouseDown}
                    onChange={handleSeekChange}
                    onMouseUp={handleSeekMouseUp}
                    onTouchEnd={handleSeekMouseUp}
                    className="flex-1 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#ff7a4d]"
                  />
                  <span>{formatTime(duration)}</span>
                </div>

                {/* Controls (Prev, Play/Pause, Next) */}
                <div className="flex items-center justify-center gap-4 mt-1">
                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      audioPlayer.previousTrack();
                    }}
                    className="text-[#868b95] hover:text-white transition-colors cursor-pointer"
                  >
                    <SkipBack size={12} />
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playSelect();
                      audioPlayer.togglePlayPause();
                    }}
                    className="w-5 h-5 rounded-full bg-[#f0592a] hover:bg-[#ff7a4d] text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {isPlaying ? <Pause size={10} /> : <Play size={10} className="ml-0.5" />}
                  </button>

                  <button
                    onClick={() => {
                      soundEngine.playClick();
                      audioPlayer.nextTrack();
                    }}
                    className="text-[#868b95] hover:text-white transition-colors cursor-pointer"
                  >
                    <SkipForward size={12} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
