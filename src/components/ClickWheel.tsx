import React, { useState } from 'react';
import { Compass, Search, Heart, Sliders, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { Channel } from '../types';
import { soundEngine } from '../utils/soundEngine';
import { playerService } from '../services/playerService';

interface ClickWheelProps {
  activeChannel: Channel;
  setActiveChannel: (ch: Channel) => void;
  onOpenClick: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  isPlaying?: boolean;
}

export const ClickWheel: React.FC<ClickWheelProps> = ({
  activeChannel,
  setActiveChannel,
  onOpenClick,
  isMuted,
  onToggleMute,
  isPlaying = false,
}) => {
  const [pressedBtn, setPressedBtn] = useState<string | null>(null);

  const handleChannelSelect = (ch: Channel) => {
    soundEngine.playClick();
    setActiveChannel(ch);
  };

  return (
    <div className="flex flex-col items-center mt-4">
      <div className="relative w-[168px] h-[168px] select-none">
        {/* Outer Wheel Ring */}
        <div
          className={`absolute inset-0 rounded-full border border-[#a4a9b0] bg-[radial-gradient(circle_at_50%_40%,#f3f5f7_0%,#dfe3e7_46%,#c0c5cc_72%,#d7dbe0_90%,#c7ccd2_100%)] shadow-[inset_0_2px_5px_rgba(255,255,255,0.75),inset_0_-4px_10px_rgba(0,0,0,0.16),0_6px_16px_rgba(0,0,0,0.22)] transition-all duration-75 ${
            pressedBtn === 'ring' ? 'scale-[0.98] shadow-[inset_0_4px_10px_rgba(0,0,0,0.3)] brightness-95' : ''
          }`}
        >
          <span className="absolute inset-[6px] rounded-full bg-[conic-gradient(from_0deg,rgba(255,255,255,0),rgba(255,255,255,0.5),rgba(0,0,0,0.05),rgba(255,255,255,0.4),rgba(0,0,0,0.04),rgba(255,255,255,0))] opacity-50 pointer-events-none" />
        </div>

        {/* Center PLAY/PAUSE button - Realistic 3D Pressed Effect */}
        <button
          onMouseDown={() => setPressedBtn('center')}
          onMouseUp={() => setPressedBtn(null)}
          onMouseLeave={() => setPressedBtn(null)}
          onClick={() => {
            soundEngine.playSelect();
            void playerService.togglePlayPause();
            onOpenClick();
          }}
          aria-label="PLAY / PAUSE"
          title="PLAY / PAUSE"
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[46%] h-[46%] rounded-full border border-[#c9cdd3] bg-[radial-gradient(circle_at_40%_34%,#ffffff_0%,#eef0f3_52%,#dde1e6_100%)] shadow-[0_3px_8px_rgba(0,0,0,0.22),inset_0_1px_2px_rgba(255,255,255,0.95),inset_0_-2px_4px_rgba(0,0,0,0.08)] opacity-95 transition-all duration-75 cursor-pointer z-10 flex flex-col items-center justify-center text-[#2b2e33] active:scale-[0.92] active:shadow-[inset_0_5px_10px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.1)] active:brightness-95 ${
            pressedBtn === 'center' ? 'scale-[0.92] shadow-[inset_0_5px_10px_rgba(0,0,0,0.35),0_1px_2px_rgba(0,0,0,0.1)] brightness-95' : ''
          }`}
        >
          <span className="absolute inset-[3px] rounded-full bg-[conic-gradient(from_210deg,rgba(255,180,220,0.28),rgba(180,220,255,0.28),rgba(200,255,215,0.26),rgba(255,232,180,0.28),rgba(255,180,220,0.28))] mix-blend-screen opacity-60 pointer-events-none" />
          {isPlaying ? <Pause size={14} className="text-[#f0592a]" /> : <Play size={14} className="ml-0.5 text-[#2b2e33]" />}
          <span className="text-[7.5px] font-mono font-bold tracking-widest text-[#5c616a] uppercase mt-0.5">
            {isPlaying ? 'PAUSE' : 'PLAY'}
          </span>
        </button>

        {/* EXPLORE - Top */}
        <button
          onMouseDown={() => setPressedBtn('ring')}
          onMouseUp={() => setPressedBtn(null)}
          onClick={() => handleChannelSelect('EXPLORE')}
          aria-label="EXPLORE"
          title="EXPLORE"
          className={`absolute z-20 top-2 left-1/2 -translate-x-1/2 w-9 h-9 flex items-center justify-center bg-transparent border-none p-0 cursor-pointer transition-all active:scale-90 ${
            activeChannel === 'EXPLORE' ? 'text-[#f0592a]' : 'text-[#2b2e33]/50 hover:text-[#2b2e33]'
          }`}
        >
          <Compass size={16} />
        </button>

        {/* SEARCH - Right */}
        <button
          onMouseDown={() => setPressedBtn('ring')}
          onMouseUp={() => setPressedBtn(null)}
          onClick={() => handleChannelSelect('SEARCH')}
          aria-label="SEARCH"
          title="SEARCH"
          className={`absolute z-20 right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-transparent border-none p-0 cursor-pointer transition-all active:scale-90 ${
            activeChannel === 'SEARCH' ? 'text-[#f0592a]' : 'text-[#2b2e33]/50 hover:text-[#2b2e33]'
          }`}
        >
          <Search size={16} />
        </button>

        {/* LIBRARY - Bottom */}
        <button
          onMouseDown={() => setPressedBtn('ring')}
          onMouseUp={() => setPressedBtn(null)}
          onClick={() => handleChannelSelect('LIBRARY')}
          aria-label="LIBRARY"
          title="LIBRARY"
          className={`absolute z-20 bottom-2 left-1/2 -translate-x-1/2 w-9 h-9 flex items-center justify-center bg-transparent border-none p-0 cursor-pointer transition-all active:scale-90 ${
            activeChannel === 'LIBRARY' ? 'text-[#f0592a]' : 'text-[#2b2e33]/50 hover:text-[#2b2e33]'
          }`}
        >
          <Heart size={16} />
        </button>

        {/* SOUND - Left */}
        <button
          onMouseDown={() => setPressedBtn('ring')}
          onMouseUp={() => setPressedBtn(null)}
          onClick={() => handleChannelSelect('SOUND')}
          aria-label="SOUND"
          title="SOUND"
          className={`absolute z-20 left-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-transparent border-none p-0 cursor-pointer transition-all active:scale-90 ${
            activeChannel === 'SOUND' ? 'text-[#f0592a]' : 'text-[#2b2e33]/50 hover:text-[#2b2e33]'
          }`}
        >
          <Sliders size={16} />
        </button>
      </div>

      {/* Auxiliary Audio Mute Toggle */}
      <button
        onClick={onToggleMute}
        title={isMuted ? "Turn Music Audio On" : "Turn Music Audio Off"}
        className="mt-2 text-[9px] font-mono text-[#2b2e33]/50 hover:text-[#2b2e33] flex items-center gap-1 uppercase tracking-wider cursor-pointer active:scale-95 transition-transform"
      >
        {isMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
        <span>{isMuted ? 'Audio Off' : 'Audio On'}</span>
      </button>
    </div>
  );
};
