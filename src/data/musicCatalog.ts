export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  language: string;
  year: string;
  duration: string;
  durationSec: number;
  coverUrl: string;
  audioUrl: string;
  genre?: string;
  isPopular?: boolean;
}

// Tracks are loaded dynamically from the configured backend dataset.
export const MUSIC_CATALOG: Track[] = [];
