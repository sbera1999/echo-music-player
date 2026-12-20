import { Track } from '../data/musicCatalog';

async function request(path: string): Promise<Track[]> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Catalog request failed (${response.status})`);
  const data = await response.json();
  return Array.isArray(data.tracks) ? data.tracks : [];
}

export interface DownloadResult {
  track: Track;
  alreadyExists: boolean;
}

async function download(query: string): Promise<DownloadResult> {
  const response = await fetch('/api/library/download', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Download failed (${response.status})`);
  return { track: data.track, alreadyExists: Boolean(data.alreadyExists) };
}

async function upload(file: File, durationSec: number): Promise<Track> {
  const url = `/api/library/upload?name=${encodeURIComponent(file.name)}&duration=${Math.round(durationSec || 0)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': file.type || 'application/octet-stream' },
    body: file
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Upload failed (${response.status})`);
  return data.track;
}

export const catalogService = {
  list: () => request('/api/catalog'),
  search: (query: string) => request(`/api/search?q=${encodeURIComponent(query)}`),
  library: () => request('/api/library'),
  download,
  upload
};
