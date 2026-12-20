import React, { useState, useEffect } from 'react';
import { Search, Play, Pause, Server, Loader2 } from 'lucide-react';
import { Track } from '../../data/musicCatalog';
import { searchService } from '../../services/searchService';
import { playerService } from '../../services/playerService';
import { soundEngine } from '../../utils/soundEngine';

export const SearchView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(playerService.getCurrentTrack());
  const [isPlaying, setIsPlaying] = useState(playerService.getIsPlaying());
  const [error, setError] = useState('');

  useEffect(() => playerService.subscribe(() => { setCurrentTrack(playerService.getCurrentTrack()); setIsPlaying(playerService.getIsPlaying()); }), []);

  const runSearch = async (q: string) => {
    setQuery(q);
    if (!q.trim()) { setSearchResults([]); return; }
    setIsSearching(true); setError('');
    try { setSearchResults(await searchService.search(q)); }
    catch (e) { setSearchResults([]); setError(e instanceof Error ? e.message : 'Search failed'); }
    finally { setIsSearching(false); }
  };

  const quickTags = ['Electronic', 'Hip-Hop', 'Lo-Fi', 'House', 'Chill'];
  const play = async (track: Track) => {
    soundEngine.playSelect();
    if (currentTrack?.id === track.id) await playerService.togglePlayPause();
    else await playerService.playTrack(track, searchResults);
  };

  return <div className="flex flex-col h-full font-mono text-[11px] leading-relaxed">
    <div className="mb-2 text-[8px] text-[#868b95] flex items-center gap-1"><Server size={10} className="text-[#ff7a4d]"/> SEARCHING ONLINE CATALOG</div>
    <div className="relative mb-2"><Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#868b95]"/><input value={query} onChange={e => runSearch(e.target.value)} placeholder="Search online music..." className="w-full bg-[#17181b] border border-[#868b95]/40 rounded pl-8 pr-7 py-1 text-white text-[10.5px] focus:outline-none focus:border-[#ff7a4d] placeholder-[#868b95]"/>{isSearching && <Loader2 size={11} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#ff7a4d] animate-spin"/>}</div>
    <div className="flex gap-1 overflow-x-auto pb-2 mb-1 rn-log">{quickTags.map(tag => <button key={tag} onClick={() => runSearch(tag)} className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[9px] text-[#ff7a4d] hover:bg-white/15 whitespace-nowrap">{tag}</button>)}</div>
    <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 rn-log"><div className="text-[#868b95] text-[9px] uppercase tracking-wider flex justify-between"><span>{searchResults.length} tracks found</span><span className="text-[#ff7a4d]">ECHO API</span></div>{error && <div className="text-red-400 text-[9px]">{error}</div>}{searchResults.map(track => { const active = currentTrack?.id === track.id; return <div key={track.id} onClick={() => play(track)} className={`flex items-center gap-2 px-2 py-1.5 rounded border cursor-pointer ${active ? 'bg-[#f0592a]/15 border-[#ff7a4d]' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}><div className="w-5 h-5 rounded flex items-center justify-center bg-white/10 text-[#ff7a4d]">{active && isPlaying ? <Pause size={10}/> : <Play size={10}/>}</div><div className="flex-1 min-w-0"><div className="font-bold text-[11px] truncate text-white">{track.title}</div><div className="text-[9px] text-[#868b95] truncate">{track.artist} · {track.genre}</div></div><span className="text-[9px] text-[#868b95]">{track.duration}</span></div>; })}</div>
  </div>;
};
