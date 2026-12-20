export type Channel = 'EXPLORE' | 'SEARCH' | 'LIBRARY' | 'SOUND';

export interface Stamp {
  id: string;
  x: number;
  y: number;
  label: string;
  rotation: number;
}

export interface ChangelogItem {
  date: string;
  time: string;
  entries: string[];
}
