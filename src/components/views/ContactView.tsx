import React from 'react';
import { Music, HardDrive, Radio } from 'lucide-react';

export const ContactView: React.FC = () => {
  const infoLinks = [
    {
      title: 'Music Catalog',
      subtitle: 'Audius online catalog - trending and search',
      icon: Radio,
      highlight: true
    },
    {
      title: 'Saved Songs',
      subtitle: 'Use the SAVED tab in LIBRARY to keep songs',
      icon: HardDrive
    },
    {
      title: 'Playback',
      subtitle: 'Click wheel or screen controls to play, pause and seek',
      icon: Music
    }
  ];

  return (
    <div className="flex flex-col h-full overflow-y-auto pr-1 text-[#e7e7ec] font-mono text-[11px] leading-relaxed rn-log">
      <div className="border-b border-[#868b95]/20 pb-2 mb-3">
        <div className="flex items-center justify-between text-[#868b95] text-[9.5px] uppercase tracking-widest mb-1">
          <span className="text-[#ff7a4d] font-bold">/help</span>
          <span>Echo</span>
        </div>
        <h3 className="text-[13px] font-bold text-white font-sans tracking-wide">
          How To Use Echo
        </h3>
      </div>

      <div className="space-y-2">
        {infoLinks.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={idx}
              className={`flex items-center gap-2.5 p-2 rounded border ${
                item.highlight
                  ? 'bg-[#f0592a]/15 border-[#ff7a4d] text-white'
                  : 'bg-white/5 border-white/10 text-[#e7e7ec]'
              }`}
            >
              <div className={`p-1.5 rounded ${item.highlight ? 'bg-[#ff7a4d] text-white' : 'bg-white/10 text-[#868b95]'}`}>
                <Icon size={14} />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-[11px] block truncate">{item.title}</span>
                <span className="text-[9.5px] text-[#868b95] block truncate">{item.subtitle}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
