import React from 'react';
import { Cpu, Award } from 'lucide-react';

export const AboutView: React.FC = () => {
  return (
    <div className="flex flex-col h-full overflow-y-auto pr-1 text-[#e7e7ec] font-mono text-[11px] leading-relaxed rn-log">
      {/* Header */}
      <div className="border-b border-[#868b95]/20 pb-2.5 mb-3">
        <div className="flex items-center justify-between text-[#868b95] text-[9.5px] uppercase tracking-widest mb-1">
          <span className="text-[#ff7a4d] font-bold">/about</span>
          <span>Echo</span>
        </div>
        <h3 className="text-[13px] font-bold text-white font-sans tracking-wide">
          Handheld Music Console
        </h3>
        <p className="text-[10px] text-[#868b95] font-serif italic mt-0.5">
          "A pocket player for online music, with the feel of real hardware."
        </p>
      </div>

      {/* Info */}
      <div className="space-y-2 mb-3">
        <p className="text-[10.5px] text-[#e7e7ec]">
          Echo plays music from the free Audius online catalog and lets you save your favorite songs to the server. It runs in the browser, so it works on a laptop or a phone.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="bg-white/5 p-2 rounded border border-white/10">
          <span className="text-[#868b95] text-[9px] uppercase tracking-wider block mb-0.5">Music Source</span>
          <span className="text-[14px] font-bold text-white font-serif">Audius</span>
        </div>
        <div className="bg-white/5 p-2 rounded border border-white/10">
          <span className="text-[#868b95] text-[9px] uppercase tracking-wider block mb-0.5">Controls</span>
          <span className="text-[12px] font-bold text-[#ff7a4d]">Click Wheel</span>
        </div>
      </div>

      {/* Features */}
      <div className="mb-3">
        <span className="text-[#868b95] text-[9.5px] uppercase tracking-widest block mb-1.5 flex items-center gap-1">
          <Cpu size={11} className="text-[#ff7a4d]" />
          Features
        </span>
        <div className="space-y-1 text-[10px]">
          <div className="flex items-center justify-between py-0.5 border-b border-white/5">
            <span className="text-[#e7e7ec]">Online streaming</span>
            <span className="text-[#868b95]">Trending + Search</span>
          </div>
          <div className="flex items-center justify-between py-0.5 border-b border-white/5">
            <span className="text-[#e7e7ec]">Saved songs</span>
            <span className="text-[#868b95]">Download from Audius</span>
          </div>
          <div className="flex items-center justify-between py-0.5 border-b border-white/5">
            <span className="text-[#e7e7ec]">Sound control</span>
            <span className="text-[#868b95]">5-Band EQ + Mute</span>
          </div>
        </div>
      </div>

      {/* Shortcuts */}
      <div className="pt-2 border-t border-[#868b95]/20">
        <span className="text-[#868b95] text-[9px] uppercase tracking-widest block mb-1 flex items-center gap-1">
          <Award size={11} className="text-[#ff7a4d]" />
          Keyboard Shortcuts
        </span>
        <p className="text-[9.5px] text-[#868b95]">
          Space Play/Pause · P Power · M Mute · Left/Right Track · Esc Back
        </p>
      </div>
    </div>
  );
};
