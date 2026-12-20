import React from 'react';
import { ChangelogItem } from '../types';

const CHANGELOG_DATA: ChangelogItem[] = [
  {
    date: '20 Dec 2026',
    time: '15:03',
    entries: [
      'new Echo title and favicon',
      'saved songs tab for Audius downloads'
    ]
  },
  {
    date: '20 Dec 2026',
    time: '14:40',
    entries: [
      'online music from Audius',
      'search and trending tracks with no local dataset'
    ]
  },
  {
    date: '20 Dec 2026',
    time: '14:10',
    entries: [
      'play/pause state stays in sync with the audio',
      '5-band equalizer and audio on/off'
    ]
  }
];

export const ChangelogWidget: React.FC = () => {
  return (
    <aside
      aria-label="Changelog"
      className="fixed left-4 bottom-4 z-20 w-[200px] max-h-[140px] overflow-y-auto font-mono text-[9px] uppercase text-[#2b2e33]/50 select-none hidden md:block rn-changelog pr-2"
    >
      <div className="tracking-[0.4em] text-[#2b2e33]/30 pt-1 mb-2 font-bold">
        Changelog
      </div>

      {CHANGELOG_DATA.map((item, idx) => (
        <div key={idx} className="mb-2.5 leading-snug">
          <div className="tracking-wider text-[#2b2e33]/40 text-[8.5px]">
            {item.date} · {item.time}
          </div>
          {item.entries.map((entry, eIdx) => (
            <div key={eIdx} className="flex gap-1 tracking-tight text-[#2b2e33]/70 normal-case">
              <span className="text-[#2b2e33]/30">·</span>
              <span className="flex-1 truncate">{entry}</span>
            </div>
          ))}
        </div>
      ))}
    </aside>
  );
};
