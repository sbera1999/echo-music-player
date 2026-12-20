import React, { useRef, useState, useEffect } from 'react';
import { Heart, Play, Pause, ListMusic, Server, Loader2, Download, HardDrive, Upload } from 'lucide-react';
import { Track } from '../../data/musicCatalog';
import { catalogService } from '../../services/catalogService';
import { audioPlayer } from '../../utils/audioPlayerEngine';
import { soundEngine } from '../../utils/soundEngine';

type LibraryTab = 'liked' | 'downloads' | 'status';

export const LibraryView: React.FC = () => {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [localTracks, setLocalTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [localLoading, setLocalLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<LibraryTab>('liked');
  const [currentTrack, setCurrentTrack] = useState<Track | null>(audioPlayer.getCurrentTrack());
  const [isPlaying, setIsPlaying] = useState(audioPlayer.getIsPlaying());
  const [query, setQuery] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const refreshLibrary = async () => {
    try { setLocalTracks(await catalogService.library()); }
    catch { /* keep the current list */ }
    finally { setLocalLoading(false); }
  };

  useEffect(() => { catalogService.list().then(setTracks).catch(() => {}).finally(() => setLoading(false)); }, []);
  useEffect(() => { void refreshLibrary(); }, []);
  useEffect(() => audioPlayer.subscribe(() => { setCurrentTrack(audioPlayer.getCurrentTrack()); setIsPlaying(audioPlayer.getIsPlaying()); }), []);

  const likedTracks = tracks.slice(0, Math.min(tracks.length, 50));
  const play = async (track: Track, queue: Track[]) => {
    soundEngine.playSelect();
    if (currentTrack?.id === track.id) await audioPlayer.togglePlayPause();
    else await audioPlayer.playTrack(track, queue);
  };

  const handleDownload = async () => {
    const q = query.trim();
    if (!q || downloading) return;
    setDownloading(true);
    setMessage('Searching and saving...');
    try {
      const result = await catalogService.download(q);
      await refreshLibrary();
      setMessage(result.alreadyExists ? 'Already in saved songs.' : `Saved: ${result.track.title}`);
      setQuery('');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Download failed');
    } finally {
      setDownloading(false);
    }
  };

  const readDuration = (file: File) => new Promise<number>((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const done = (value: number) => { URL.revokeObjectURL(url); resolve(value); };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => done(Number.isFinite(audio.duration) ? audio.duration : 0);
    audio.onerror = () => done(0);
    audio.src = url;
  });

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || !files.length || uploading) return;
    const list = Array.from(files);
    setUploading(true);
    let done = 0;
    let firstError = '';
    for (const file of list) {
      setMessage(`Adding ${done + 1} of ${list.length}: ${file.name}`);
      try {
        const duration = await readDuration(file);
        await catalogService.upload(file, duration);
        done += 1;
      } catch (e) {
        if (!firstError) firstError = `${file.name}: ${e instanceof Error ? e.message : 'failed'}`;
      }
    }
    await refreshLibrary();
    setMessage(firstError ? `Added ${done}. ${firstError}` : `Added ${done} song${done === 1 ? '' : 's'} to saved songs.`);
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const trackRow = (track: Track, queue: Track[]) => {
    const active = currentTrack?.id === track.id;
    return <div key={track.id} onClick={() => play(track, queue)} className={`flex items-center gap-2 px-2 py-1.5 rounded border cursor-pointer ${active ? 'bg-[#f0592a]/15 border-[#ff7a4d]' : 'bg-white/5 border-white/10'}`}><div className="w-5 h-5 rounded flex items-center justify-center bg-white/10 text-[#ff7a4d]">{active && isPlaying ? <Pause size={10} /> : <Play size={10} />}</div><div className="flex-1 min-w-0"><div className="font-bold text-white text-[11px] truncate">{track.title}</div><div className="text-[9px] text-[#868b95] truncate">{track.artist} · {track.genre}</div></div><span className="text-[9px] text-[#868b95]">{track.duration}</span></div>;
  };

  return <div className="flex flex-col h-full font-mono text-[11px] leading-relaxed">
    <div className="flex gap-1 mb-2">
      <button onClick={() => setActiveTab('liked')} className={`flex-1 py-1 rounded border text-[8px] ${activeTab === 'liked' ? 'border-[#ff7a4d] bg-[#f0592a]/20 text-[#ff7a4d]' : 'border-white/10 text-[#868b95]'}`}>CATALOG ({likedTracks.length})</button>
      <button onClick={() => setActiveTab('downloads')} className={`flex-1 py-1 rounded border text-[8px] ${activeTab === 'downloads' ? 'border-[#ff7a4d] bg-[#f0592a]/20 text-[#ff7a4d]' : 'border-white/10 text-[#868b95]'}`}>SAVED ({localTracks.length})</button>
      <button onClick={() => setActiveTab('status')} className={`flex-1 py-1 rounded border text-[8px] ${activeTab === 'status' ? 'border-[#ff7a4d] bg-[#f0592a]/20 text-[#ff7a4d]' : 'border-white/10 text-[#868b95]'}`}>STATUS</button>
    </div>
    <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 rn-log">
      {loading && activeTab === 'liked' ? <div className="py-8 flex justify-center"><Loader2 size={18} className="animate-spin text-[#ff7a4d]" /></div> : activeTab === 'liked' ? likedTracks.map(track => trackRow(track, likedTracks)) : activeTab === 'downloads' ? <>
        <div className="flex gap-1 mb-1">
          <div className="relative flex-1"><Download size={11} className="absolute left-2 top-1/2 -translate-y-1/2 text-[#868b95]" /><input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void handleDownload(); }} placeholder="Song name to save..." className="w-full bg-[#17181b] border border-[#868b95]/40 rounded pl-7 pr-2 py-1 text-white text-[10px] focus:outline-none focus:border-[#ff7a4d] placeholder-[#868b95]" /></div>
          <button onClick={() => void handleDownload()} disabled={downloading || !query.trim()} className="px-2 py-1 rounded bg-[#f0592a] text-white text-[9px] font-bold disabled:opacity-40 flex items-center gap-1">{downloading ? <Loader2 size={10} className="animate-spin" /> : <Download size={10} />} SAVE</button>
        </div>
        {message && <div className="text-[9px] text-[#ff7a4d] break-words">{message}</div>}
        <input ref={fileInputRef} type="file" accept="audio/*,.mp3,.wav,.flac,.ogg,.m4a,.aac" multiple className="hidden" onChange={e => void handleUploadFiles(e.target.files)} />
        <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="w-full px-2 py-1 rounded border border-[#ff7a4d]/60 text-[#ff7a4d] text-[9px] font-bold disabled:opacity-40 flex items-center justify-center gap-1">{uploading ? <Loader2 size={10} className="animate-spin" /> : <Upload size={10} />} ADD MY MUSIC FROM THIS DEVICE</button>
        <div className="text-[8px] text-[#868b95]">Your files stay on the computer that runs Echo. Other devices play them from there. Any device can also add songs.</div>
        {localLoading ? <div className="py-6 flex justify-center"><Loader2 size={16} className="animate-spin text-[#ff7a4d]" /></div> : localTracks.length === 0 ? <div className="py-6 text-center text-[9px] text-[#868b95] flex flex-col items-center gap-1.5"><HardDrive size={16} className="text-[#ff7a4d]" /><span>NO SAVED SONGS YET</span><span className="text-[8px]">Type a song name above, or add your own music file. Audius saves only tracks that allow downloads.</span></div> : localTracks.map(track => trackRow(track, localTracks))}
      </> : <div className="space-y-2">
        <div className="p-2 rounded bg-white/5 border border-white/10"><div className="flex items-center gap-2 mb-1"><Server size={14} className="text-[#ff7a4d]" /><span className="font-bold text-white text-[11px]">Online Music Backend</span></div><span className="text-[9px] text-[#868b95]">{tracks.length} tracks from Audius delivered through /api/catalog</span></div>
        <div className="p-2 rounded bg-white/5 border border-white/10"><div className="flex items-center gap-2 mb-1"><ListMusic size={14} className="text-[#ff7a4d]" /><span className="font-bold text-white text-[11px]">Automatic Refresh</span></div><span className="text-[9px] text-[#868b95]">The backend gets trending tracks from Audius and streams them over the internet. No local songs are needed.</span></div>
        <div className="p-2 rounded bg-white/5 border border-white/10"><div className="flex items-center gap-2 mb-1"><Heart size={14} className="text-[#ff7a4d]" /><span className="font-bold text-white text-[11px]">Saved Songs</span></div><span className="text-[9px] text-[#868b95]">{localTracks.length} songs downloaded from Audius and stored on the server.</span></div>
      </div>}
    </div>
  </div>;
};
