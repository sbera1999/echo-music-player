import { Track } from '../data/musicCatalog';

export type PlayerStateListener = () => void;
export type EqualizerPreset = 'CRT Warmth' | 'Bass Boost' | 'Lo-Fi Chill' | 'Hi-Fi Clean';

type EQBand = { frequency: number; gain: number };

const PRESET_GAINS: Record<EqualizerPreset, number[]> = {
  'CRT Warmth': [4, 2, 1, -1, -2],
  'Bass Boost': [9, 5, 1, -1, -2],
  'Lo-Fi Chill': [5, 2, -2, -3, -5],
  'Hi-Fi Clean': [1, 0, 0, 1, 2],
};

export class PlayerService {
  private currentTrack: Track | null = null;
  private queue: Track[] = [];
  private isPlaying = false;
  private currentTime = 0;
  private duration = 0;
  private volume = 0.8;
  private muted = false;
  private equalizerPreset: EqualizerPreset = 'CRT Warmth';
  private equalizerBands: EQBand[] = [
    { frequency: 60, gain: 4 },
    { frequency: 250, gain: 2 },
    { frequency: 1000, gain: 1 },
    { frequency: 4000, gain: -1 },
    { frequency: 12000, gain: -2 },
  ];
  private listeners = new Set<PlayerStateListener>();
  private visualizerBars = [15,20,15,10,25,20,15,10,20,15];
  private timer: number | null = null;
  private audio: HTMLAudioElement | null = null;

  // Web Audio nodes for a real playback equalizer.
  private audioContext: AudioContext | null = null;
  private eqNodes: BiquadFilterNode[] = [];
  private masterGain: GainNode | null = null;

  subscribe(listener: PlayerStateListener) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }
  private notify() { this.listeners.forEach(listener => listener()); }

  private startVisualizer() {
    if (this.timer) return;
    this.timer = window.setInterval(() => {
      // Keep the UI visualizer lively while audio is playing.
      this.visualizerBars = this.visualizerBars.map(() => Math.floor(Math.random() * 85) + 10);
      this.notify();
    }, 120);
  }
  private stopVisualizer() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    this.visualizerBars = [15,20,15,10,25,20,15,10,20,15];
  }

  private stopNativeAudio() {
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
      this.audio.load();
      this.audio = null;
    }
    this.eqNodes = [];
    this.masterGain = null;
    if (this.audioContext) {
      const oldContext = this.audioContext;
      this.audioContext = null;
      void oldContext.close().catch(() => { /* ignored */ });
    }
  }

  private async setupAudioGraph(audio: HTMLAudioElement) {
    const AudioContextCtor = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextCtor) {
      audio.volume = this.muted ? 0 : this.volume;
      return;
    }

    const context = new AudioContextCtor();
    const source = context.createMediaElementSource(audio);
    const master = context.createGain();
    const filters = this.equalizerBands.map((band, index) => {
      const filter = context.createBiquadFilter();
      filter.type = index === 0 ? 'lowshelf' : index === this.equalizerBands.length - 1 ? 'highshelf' : 'peaking';
      filter.frequency.value = band.frequency;
      filter.Q.value = index === 0 || index === this.equalizerBands.length - 1 ? 0.7 : 1.1;
      filter.gain.value = band.gain;
      return filter;
    });

    source.connect(filters[0]);
    for (let i = 0; i < filters.length - 1; i++) filters[i].connect(filters[i + 1]);
    filters[filters.length - 1].connect(master);
    master.connect(context.destination);

    this.audioContext = context;
    this.eqNodes = filters;
    this.masterGain = master;
    this.applyOutputGain();

    if (context.state === 'suspended') {
      try { await context.resume(); } catch { /* browser will resume on play gesture */ }
    }
  }

  private applyOutputGain() {
    const value = this.muted ? 0 : this.volume;
    if (this.masterGain && this.audioContext) {
      this.masterGain.gain.setTargetAtTime(value, this.audioContext.currentTime, 0.015);
    }
    if (this.audio) this.audio.volume = this.masterGain ? 1 : value;
  }

  private ensureNativeAudio(track: Track) {
    this.stopNativeAudio();
    const audio = new Audio(track.audioUrl);
    audio.preload = 'metadata';
    audio.volume = this.muted ? 0 : this.volume;

    audio.addEventListener('loadedmetadata', () => {
      this.duration = Number.isFinite(audio.duration) ? audio.duration : track.durationSec;
      this.notify();
    });
    audio.addEventListener('timeupdate', () => {
      this.currentTime = audio.currentTime;
      this.duration = Number.isFinite(audio.duration) ? audio.duration : track.durationSec;
      // Always synchronize the UI with the REAL HTML audio element.
      // This prevents the PLAY/PAUSE button from becoming stale.
      this.isPlaying = !audio.paused && !audio.ended;
      if (this.isPlaying) this.startVisualizer(); else this.stopVisualizer();
      this.notify();
    });
    audio.addEventListener('play', () => {
      this.isPlaying = true;
      this.startVisualizer();
      this.notify();
    });
    audio.addEventListener('playing', () => {
      this.isPlaying = true;
      this.startVisualizer();
      this.notify();
    });
    audio.addEventListener('pause', () => {
      this.isPlaying = false;
      this.stopVisualizer();
      this.notify();
    });
    audio.addEventListener('ended', () => {
      this.isPlaying = false;
      this.stopVisualizer();
      this.notify();
      void this.nextTrack();
    });
    audio.addEventListener('error', () => {
      this.isPlaying = false;
      this.stopVisualizer();
      this.notify();
    });

    this.audio = audio;
    void this.setupAudioGraph(audio);
    return audio;
  }

  setQueue(tracks: Track[]) { this.queue = tracks.filter(track => Boolean(track.audioUrl)); }

  async playTrack(track: Track, queue?: Track[]) {
    if (queue) this.setQueue(queue);
    if (!this.queue.some(item => item.id === track.id)) this.queue = [...this.queue, track];
    this.currentTrack = track;
    this.currentTime = 0;
    this.duration = track.durationSec;
    this.isPlaying = false;
    this.notify();
    const audio = this.ensureNativeAudio(track);
    try {
      await audio.play();
      if (this.audioContext?.state === 'suspended') await this.audioContext.resume();
    } catch (error) {
      this.isPlaying = false;
      this.notify();
      throw error;
    }
  }

  async togglePlayPause() {
    if (!this.currentTrack || !this.audio) return;
    if (this.audio.paused) {
      if (this.audioContext?.state === 'suspended') {
        try { await this.audioContext.resume(); } catch { /* ignored */ }
      }
      await this.audio.play();
    } else {
      this.audio.pause();
    }
  }

  pause() {
    if (this.audio && !this.audio.paused) this.audio.pause();
    else if (this.isPlaying) {
      this.isPlaying = false;
      this.stopVisualizer();
      this.notify();
    }
  }

  async nextTrack() {
    if (!this.currentTrack || !this.queue.length) return;
    const index = Math.max(0, this.queue.findIndex(item => item.id === this.currentTrack?.id));
    await this.playTrack(this.queue[(index + 1) % this.queue.length]);
  }

  async previousTrack() {
    if (!this.currentTrack || !this.queue.length) return;
    const index = Math.max(0, this.queue.findIndex(item => item.id === this.currentTrack?.id));
    await this.playTrack(this.queue[(index - 1 + this.queue.length) % this.queue.length]);
  }

  setIsSeeking(_: boolean) {}

  async seek(seconds: number) {
    const safe = Math.max(0, Math.min(seconds, this.getDuration() || seconds));
    this.currentTime = safe;
    if (this.audio) this.audio.currentTime = safe;
    this.notify();
  }

  async setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    this.applyOutputGain();
    this.notify();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.applyOutputGain();
    this.notify();
    return this.muted;
  }

  setMuted(value: boolean) {
    this.muted = Boolean(value);
    this.applyOutputGain();
    this.notify();
  }

  setEqualizerPreset(preset: EqualizerPreset) {
    this.equalizerPreset = preset;
    const gains = PRESET_GAINS[preset];
    this.equalizerBands = this.equalizerBands.map((band, index) => ({ ...band, gain: gains[index] ?? 0 }));
    this.eqNodes.forEach((node, index) => {
      const gain = gains[index] ?? 0;
      if (this.audioContext) node.gain.setTargetAtTime(gain, this.audioContext.currentTime, 0.03);
      else node.gain.value = gain;
    });
    this.notify();
  }

  setEqualizerBand(index: number, gain: number) {
    if (index < 0 || index >= this.equalizerBands.length) return;
    const safeGain = Math.max(-12, Math.min(12, gain));
    this.equalizerBands[index] = { ...this.equalizerBands[index], gain: safeGain };
    const node = this.eqNodes[index];
    if (node) {
      if (this.audioContext) node.gain.setTargetAtTime(safeGain, this.audioContext.currentTime, 0.03);
      else node.gain.value = safeGain;
    }
    this.notify();
  }

  getCurrentTrack() { return this.currentTrack; }
  getIsPlaying() {
    // Use the actual media element as the source of truth whenever available.
    if (this.audio) return !this.audio.paused && !this.audio.ended;
    return this.isPlaying;
  }
  getCurrentTime() { return this.currentTime; }
  getDuration() { return this.duration || this.currentTrack?.durationSec || 0; }
  getVolume() { return this.volume; }
  getMuted() { return this.muted; }
  getEqualizerPreset() { return this.equalizerPreset; }
  getEqualizerBands() { return this.equalizerBands.map(band => ({ ...band })); }
  getVisualizerBars() { return this.visualizerBars; }
}

export const playerService = new PlayerService();
