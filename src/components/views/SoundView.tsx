import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Sliders, Radio, Disc } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';
import { audioPlayer } from '../../utils/audioPlayerEngine';
import { EqualizerPreset } from '../../services/playerService';

const presets: EqualizerPreset[] = ['CRT Warmth', 'Bass Boost', 'Lo-Fi Chill', 'Hi-Fi Clean'];
const bandLabels = ['60Hz', '250Hz', '1kHz', '4kHz', '12kHz'];

export const SoundView: React.FC = () => {
  const [isEffectsMuted, setIsEffectsMuted] = useState<boolean>(soundEngine.getMuted());
  const [preset, setPreset] = useState<EqualizerPreset>(audioPlayer.getEqualizerPreset());
  const [volume, setVolume] = useState<number>(audioPlayer.getVolume());
  const [bars, setBars] = useState<number[]>(audioPlayer.getVisualizerBars());
  const [bands, setBands] = useState(audioPlayer.getEqualizerBands());

  useEffect(() => {
    const unsubscribe = audioPlayer.subscribe(() => {
      setVolume(audioPlayer.getVolume());
      setBars(audioPlayer.getVisualizerBars());
      setPreset(audioPlayer.getEqualizerPreset());
      setBands(audioPlayer.getEqualizerBands());
    });
    return unsubscribe;
  }, []);

  const handleToggleEffects = () => {
    const muted = soundEngine.toggleMute();
    setIsEffectsMuted(muted);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    void audioPlayer.setVolume(parseFloat(e.target.value));
  };

  const handlePreset = (p: EqualizerPreset) => {
    soundEngine.playClick();
    audioPlayer.setEqualizerPreset(p);
  };

  return (
    <div className="flex flex-col h-full font-mono text-[11px] leading-relaxed">
      <div className="border-b border-[#868b95]/20 pb-1.5 mb-2.5 flex items-center justify-between flex-shrink-0">
        <span className="text-[#ff7a4d] font-bold">/sound</span>
        <span className="text-[9.5px] text-[#868b95] flex items-center gap-1">
          <Sliders size={11} className="text-[#ff7a4d]" /> Live Audio EQ
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 rn-log">
        <div className="p-2.5 rounded bg-white/5 border border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded ${isEffectsMuted ? 'bg-red-500/20 text-red-400' : 'bg-[#f0592a]/20 text-[#ff7a4d]'}`}>
              {isEffectsMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </div>
            <div>
              <span className="font-bold text-white text-[11px] block">Button Effects</span>
              <span className="text-[9px] text-[#868b95]">{isEffectsMuted ? 'Muted' : 'Tactile Audio Active'}</span>
            </div>
          </div>
          <button onClick={handleToggleEffects} className={`px-2.5 py-1 rounded text-[9.5px] uppercase font-bold tracking-wider cursor-pointer border ${isEffectsMuted ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-[#f0592a] border-[#ff7a4d] text-white'}`}>
            {isEffectsMuted ? 'Unmute' : 'Mute'}
          </button>
        </div>

        <div className="p-2.5 rounded bg-white/5 border border-white/10">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[9.5px] text-[#868b95] uppercase font-bold flex items-center gap-1"><Radio size={11} className="text-[#ff7a4d]" /> Master Volume</span>
            <span className="text-[10px] text-white font-bold">{Math.round(volume * 100)}%</span>
          </div>
          <input type="range" min={0} max={1} step={0.01} value={volume} onChange={handleVolumeChange} className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#ff7a4d]" />
        </div>

        <div>
          <span className="text-[9px] text-[#868b95] uppercase tracking-wider block mb-1.5 font-bold">Equalizer Preset — Real Audio Processing</span>
          <div className="grid grid-cols-2 gap-1.5">
            {presets.map((p) => (
              <button key={p} onClick={() => handlePreset(p)} className={`p-1.5 rounded border text-[9.5px] uppercase font-mono text-center cursor-pointer transition-all ${preset === p ? 'border-[#ff7a4d] bg-[#f0592a]/20 text-[#ff7a4d] font-bold shadow-sm' : 'border-white/10 bg-transparent text-[#868b95] hover:text-white'}`}>
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="p-2.5 rounded bg-white/5 border border-white/10">
          <div className="flex justify-between items-center mb-2"><span className="text-[9px] text-[#868b95] uppercase font-bold">Manual 5-Band Equalizer</span><span className="text-[8px] text-[#ff7a4d]">LIVE</span></div>
          <div className="space-y-1.5">
            {bands.map((band, index) => (
              <div key={band.frequency} className="grid grid-cols-[34px_1fr_32px] items-center gap-2 text-[8px]">
                <span className="text-[#868b95]">{bandLabels[index]}</span>
                <input type="range" min={-12} max={12} step={1} value={band.gain} onChange={(e) => audioPlayer.setEqualizerBand(index, Number(e.target.value))} className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#ff7a4d]" />
                <span className="text-white text-right">{band.gain > 0 ? '+' : ''}{band.gain}dB</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-2 rounded bg-black/40 border border-white/10">
          <div className="flex items-center justify-between text-[8.5px] text-[#868b95] uppercase mb-1.5"><span>Spectrum Analyzer</span><span className="text-[#ff7a4d] font-bold flex items-center gap-1"><Disc size={9} className={audioPlayer.getIsPlaying() ? 'animate-spin' : ''} /> {preset}</span></div>
          <div className="flex items-end justify-between h-8 px-2 gap-1 bg-white/5 rounded p-1">
            {bars.map((height, idx) => <div key={idx} style={{ height: `${height}%` }} className="flex-1 bg-gradient-to-t from-[#f0592a] to-[#ff7a4d] rounded-t transition-all duration-100" />)}
          </div>
        </div>
      </div>
    </div>
  );
};
