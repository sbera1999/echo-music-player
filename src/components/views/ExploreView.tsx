import React, { useState, useEffect, useMemo } from 'react';
import { Play, Pause, Heart, Disc, AlertCircle, Loader2, Server, Database } from 'lucide-react';
import { Track } from '../../data/musicCatalog';
import { searchService } from '../../services/searchService';
import { playerService } from '../../services/playerService';
import { soundEngine } from '../../utils/soundEngine';

export const ExploreView: React.FC = () => {
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [currentTrack, setCurrentTrack] = useState<Track | null>(playerService.getCurrentTrack());
  const [isPlaying, setIsPlaying] = useState<boolean>(playerService.getIsPlaying());
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => playerService.subscribe(() => {
    setCurrentTrack(playerService.getCurrentTrack());
    setIsPlaying(playerService.getIsPlaying());
  }), []);

  useEffect(() => {
    let active = true;
    searchService.trending()
      .then(results => { if (active) setTracks(results); })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : 'Unable to reach ECHO backend'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const genres = useMemo(() => ['All', ...Array.from(new Set(tracks.map(t => t.genre || t.language))).slice(0, 12)], [tracks]);
  const filteredTracks = selectedGenre === 'All' ? tracks : tracks.filter(t => (t.genre || t.language) === selectedGenre);

  const handleTrackClick = async (track: Track) => {
    soundEngine.playSelect();
    try {
      if (currentTrack?.id === track.id) await playerService.togglePlayPause();
      else await playerService.playTrack(track, filteredTracks);
    } catch (err) { setError(err instanceof Error ? err.message : 'Playback failed'); }
  };

  return (
    <div className="flex flex-col h-full font-mono text-[11px] leading-relaxed">
      <div className="mb-2 flex items-center justify-between rounded border border-[#ff7a4d]/30 bg-[#f0592a]/5 px-2 py-1.5 text-[8px] text-[#b9bdc5]">
        <span className="flex items-center gap-1"><Database size={10} className="text-[#ff7a4d]" /> ONLINE CATALOG</span>
        <span className="text-[#ff7a4d]">{tracks.length} TRACKS DETECTED</span>
      </div>
      <div className="flex gap-1 overflow-x-auto pb-2 mb-1 flex-shrink-0 rn-log">
        {genres.map(genre => <button key={genre} onClick={() => setSelectedGenre(genre)} className={`px-2 py-0.5 rounded border text-[9px] uppercase tracking-wider whitespace-nowrap cursor-pointer ${selectedGenre === genre ? 'border-[#ff7a4d] bg-[#f0592a]/20 text-[#ff7a4d] font-bold' : 'border-white/10 text-[#868b95] hover:text-white'}`}>{genre}</button>)}
      </div>
      <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 rn-log">
        {loading && <div className="py-8 flex justify-center"><Loader2 size={18} className="animate-spin text-[#ff7a4d]" /></div>}
        {error && <div className="text-[9px] text-red-400 flex gap-1"><AlertCircle size={11} />{error}</div>}
        {!loading && !error && tracks.length === 0 && <div className="py-8 text-center text-[9px] text-[#868b95] flex flex-col items-center gap-2"><Server size={18} className="text-[#ff7a4d]"/><span>NO ONLINE TRACKS FOUND</span><span className="text-[8px]">Check your internet connection and the backend, then try again.</span></div>}
        {!loading && !error && filteredTracks.map(track => {
          const active = currentTrack?.id === track.id;
          return <div key={track.id} onClick={() => handleTrackClick(track)} className={`flex items-center gap-2 px-2 py-1.5 rounded border cursor-pointer ${active ? 'bg-[#f0592a]/15 border-[#ff7a4d]' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}>
            <div className="w-6 h-6 rounded flex items-center justify-center bg-white/10 text-[#ff7a4d]">{active && isPlaying ? <Pause size={11}/> : <Play size={11} className="ml-0.5"/>}</div>
            <div className="flex-1 min-w-0"><div className="font-bold text-white truncate">{track.title}</div><div className="text-[9px] text-[#868b95] truncate">{track.artist} · <span className="text-[#ff7a4d]">{track.genre || track.language}</span></div></div>
            <button onClick={(e) => { e.stopPropagation(); setLikedIds(prev => prev.includes(track.id) ? prev.filter(x => x !== track.id) : [...prev, track.id]); }} className="text-[#868b95] hover:text-[#ff7a4d]">{likedIds.includes(track.id) ? <Heart size={12} className="fill-[#ff7a4d] text-[#ff7a4d]"/> : <Disc size={12}/>}</button>
          </div>;
        })}
      </div>
    </div>
  );
};
