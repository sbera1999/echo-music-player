import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Channel } from '../types';
import { ScreenDisplay } from './ScreenDisplay';
import { ClickWheel } from './ClickWheel';
import { soundEngine } from '../utils/soundEngine';
import { playerService } from '../services/playerService';

interface HandheldDeviceProps {
  isMuted: boolean;
  onToggleMute: () => void;
}

export const HandheldDevice: React.FC<HandheldDeviceProps> = ({ isMuted, onToggleMute }) => {
  const [isPowerOn, setIsPowerOn] = useState<boolean>(true);
  const [activeChannel, setActiveChannel] = useState<Channel>('EXPLORE');
  const [isPlaying, setIsPlaying] = useState<boolean>(playerService.getIsPlaying());
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(1);
  const [box, setBox] = useState<{ w: number; h: number }>({ w: 370, h: 0 });

  // Fit the whole device in the browser window: scale it down when the
  // window is shorter or narrower than the device. No page scroll.
  useLayoutEffect(() => {
    const measure = () => {
      const el = contentRef.current;
      if (!el) return;
      const w = el.offsetWidth || 370;
      const h = el.offsetHeight || 1;
      const availW = window.innerWidth - 16;
      const availH = window.innerHeight - 16;
      const next = Math.min(1, availW / w, availH / h);
      setBox({ w, h });
      setScale(next > 0 ? next : 0.1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (contentRef.current) ro.observe(contentRef.current);
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = playerService.subscribe(() => {
      setIsPlaying(playerService.getIsPlaying());
    });
    return unsubscribe;
  }, []);

  const handlePowerToggle = () => {
    if (isPowerOn) {
      // Hardware behavior: powering the device off must stop active playback.
      playerService.pause();
      soundEngine.playPowerOff();
      setIsPowerOn(false);
    } else {
      soundEngine.playBoot();
      setIsPowerOn(true);
    }
  };

  const handleBackClick = () => {
    soundEngine.playClick();
    setActiveChannel('EXPLORE');
  };

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return; // Don't trigger shortcuts when typing in inputs
      }

      if (e.key === 'p' || e.key === 'P') {
        handlePowerToggle();
      } else if (e.key === 'Escape' || e.key === 'Backspace') {
        handleBackClick();
      } else if (e.key === 'm' || e.key === 'M') {
        onToggleMute();
      } else if (e.key === ' ') {
        e.preventDefault();
        soundEngine.playSelect();
        playerService.togglePlayPause();
      } else if (e.key === 'ArrowRight') {
        soundEngine.playClick();
        playerService.nextTrack();
      } else if (e.key === 'ArrowLeft') {
        soundEngine.playClick();
        playerService.previousTrack();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPowerOn, onToggleMute]);

  return (
    <div
      role="main"
      aria-label="echo. music player console"
      className="relative z-10 select-none flex shrink-0"
      style={{ width: box.w * scale, height: box.h * scale }}
    >
      <div
        ref={contentRef}
        className="absolute top-0 left-0 origin-top-left"
        style={{ width: box.w || 370, transform: `scale(${scale})` }}
      >
        {/* Physical POWER Side Button (Left) */}
        <button
          onClick={handlePowerToggle}
          aria-label="Power"
          className="rn-side absolute z-[30] border-none bg-gradient-to-r from-[#c9481d] via-[#f0592a] to-[#ff7a4d] left-[calc(50%-132px)] bottom-[156px] w-[9px] h-[54px] rounded-[4.5px] cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.32),inset_0_1px_1px_rgba(255,255,255,0.55)] transition-opacity active:brightness-95 active:scale-95"
        >
          <span className="rn-tip">POWER (P)</span>
          <span aria-hidden="true" className="absolute top-[100%] left-1/2 -translate-x-1/2 mt-1.5 text-[7px] tracking-[0.18em] text-[#2b2e33]/50 font-mono font-bold whitespace-nowrap pointer-events-none">
            POWER
          </span>
        </button>

        {/* Physical BACK Side Button (Right) */}
        <button
          onClick={handleBackClick}
          aria-label="Back"
          className="rn-side absolute z-[30] border-none bg-gradient-to-r from-[#5c616a] via-[#71767f] to-[#868c95] left-[calc(50%+122px)] bottom-[101px] w-[11px] h-[34px] rounded-[5.5px] cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.32),inset_0_1px_1px_rgba(255,255,255,0.55)] transition-opacity active:brightness-95 active:scale-95"
        >
          <span className="rn-tip">BACK (ESC)</span>
          <span aria-hidden="true" className="absolute top-[100%] left-1/2 -translate-x-1/2 mt-1.5 text-[7px] tracking-[0.18em] text-[#2b2e33]/45 font-mono font-bold whitespace-nowrap pointer-events-none">
            BACK
          </span>
        </button>

        {/* Metallic Device Shell Body */}
        <div className="relative rounded-[46px] p-5 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.045)_0px,rgba(255,255,255,0.045)_1px,rgba(0,0,0,0.014)_1px,rgba(0,0,0,0.014)_2px),linear-gradient(158deg,#eef1f3_0%,#d5dade_24%,#bfc5cc_52%,#d9dee2_74%,#c4cad1_100%)] border border-[#a6abb2] shadow-[0_1px_0_rgba(255,255,255,0.85)_inset,0_26px_60px_rgba(50,60,72,0.4),0_2px_0_rgba(0,0,0,0.05)]">
          
          {/* Hardware Header Brand Bar: echo. MUSIC V2.1 */}
          <div className="relative flex items-center mb-3">
            <div className="flex items-baseline text-[#888e96] font-sans filter drop-shadow-[0_1px_0.5px_rgba(255,255,255,0.95)]">
              <span className="text-[19px] font-black tracking-tight text-[#737880]">
                echo
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#f0592a] inline-block ml-[2px]"></span>
            </div>

            <span className="ml-2 text-[8.5px] tracking-[0.22em] text-[#888e96] uppercase font-mono shadow-sm">
              MUSIC V2.1
            </span>

            {/* Speaker Grille Dots */}
            <span aria-hidden="true" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex gap-1">
              {[...Array(7)].map((_, idx) => (
                <span key={idx} className="w-[3px] h-[3px] rounded-full bg-[radial-gradient(circle_at_50%_65%,#969ca3_0%,#6e747b_40%,#52585f_100%)] shadow-[inset_0_0.6px_0.8px_rgba(0,0,0,0.55),0_0.6px_0_rgba(255,255,255,0.75)]" />
              ))}
            </span>

            {/* LED Status Light */}
            <span
              className={`ml-auto w-2 h-2 rounded-full transition-all duration-300 ${
                isPowerOn
                  ? 'bg-[#f0592a] shadow-[0_0_8px_#f0592a]'
                  : 'bg-[#9aa0a8] shadow-[inset_0_1px_1px_rgba(0,0,0,0.2)]'
              }`}
            />
          </div>

          {/* CRT Screen Display */}
          <ScreenDisplay
            isPowerOn={isPowerOn}
            activeChannel={activeChannel}
          />

          {/* Click Wheel Controller */}
          <ClickWheel
            activeChannel={activeChannel}
            setActiveChannel={setActiveChannel}
            onOpenClick={() => {}}
            isMuted={isMuted}
            onToggleMute={onToggleMute}
            isPlaying={isPlaying}
          />
        </div>

        {/* Footer Copyright Text */}
        <div className="text-center mt-3.5 text-[9px] tracking-[0.4em] uppercase text-[#2b2e33]/50 font-mono">
          Copyright 2026 © - Sound Console
        </div>
      </div>
    </div>
  );
};
