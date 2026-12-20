import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const parsedPort = Number(process.env.PORT);
const PORT = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3001;

// Online music source: Audius public API (free).
const AUDIUS_API = 'https://api.audius.co/v1';
const AUDIUS_APP_NAME = 'ECHO';
const TRENDING_LIMIT = 100;
const SEARCH_LIMIT = 30;
const CACHE_TTL_MS = 30 * 1000;

// Local library: songs downloaded from Audius (only tracks marked downloadable).
const LIBRARY_DIR = process.env.LIBRARY_DIR ? path.resolve(process.env.LIBRARY_DIR) : path.join(__dirname, 'library');
const LIBRARY_INDEX = path.join(LIBRARY_DIR, 'library.json');
const MAX_DOWNLOAD_BYTES = 200 * 1024 * 1024;
const DOWNLOAD_ATTEMPTS = 6;

// Optional password for online hosting. Set ECHO_PASSWORD to turn it on.
const ECHO_PASSWORD = process.env.ECHO_PASSWORD || '';

const AUDIO_TYPES = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac'
};

let trendingCache = { tracks: [], at: 0 };
let lastScan = null;

function formatDuration(secs) {
  const total = Math.max(0, Math.floor(secs || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function publicTrack(track) {
  const secs = Number(track.duration) || 0;
  const genre = track.genre || 'Uncategorized';
  return {
    id: String(track.id),
    title: track.title || 'Untitled Track',
    artist: track.user?.name || 'Audius Artist',
    album: genre,
    language: genre,
    year: track.release_date ? String(track.release_date).slice(0, 4) : 'Audius',
    duration: formatDuration(secs),
    durationSec: secs,
    genre,
    coverUrl: track.artwork?.['480x480'] || track.artwork?.['150x150'] || '',
    audioUrl: `/api/stream/${encodeURIComponent(track.id)}`,
    isPopular: true
  };
}

function isPlayable(track) {
  return Boolean(track && track.id) && track.is_streamable !== false && track.is_delete !== true;
}

async function audiusGet(pathname, params = {}) {
  const url = new URL(AUDIUS_API + pathname);
  url.searchParams.set('app_name', AUDIUS_APP_NAME);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  }
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`Audius request failed (${response.status})`);
  const data = await response.json();
  return Array.isArray(data.data) ? data.data : [];
}

async function getTrending(force = false) {
  const fresh = Date.now() - trendingCache.at < CACHE_TTL_MS;
  if (!force && fresh && trendingCache.tracks.length) return trendingCache.tracks;
  const rows = await audiusGet('/tracks/trending', { limit: TRENDING_LIMIT, time: 'week' });
  const tracks = rows.filter(isPlayable).map(publicTrack);
  trendingCache = { tracks, at: Date.now() };
  lastScan = new Date().toISOString();
  return tracks;
}

async function searchTracks(query) {
  const rows = await audiusGet('/tracks/search', { query, limit: SEARCH_LIMIT });
  return rows.filter(isPlayable).map(publicTrack);
}

/* ---------- Local downloaded library ---------- */

function ensureLibraryDir() {
  fs.mkdirSync(LIBRARY_DIR, { recursive: true });
}

function readLibrary() {
  try {
    const data = JSON.parse(fs.readFileSync(LIBRARY_INDEX, 'utf8'));
    return Array.isArray(data.tracks) ? data.tracks : [];
  } catch {
    return [];
  }
}

function writeLibrary(tracks) {
  ensureLibraryDir();
  const tmp = `${LIBRARY_INDEX}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify({ tracks }, null, 2));
  fs.renameSync(tmp, LIBRARY_INDEX);
}

function localTrackPublic(entry) {
  const { file, sourceId, sizeBytes, downloadedAt, ...rest } = entry;
  return rest;
}

function safeNamePart(value) {
  const cleaned = String(value || '')
    .normalize('NFC')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return cleaned || 'track';
}

function pickExtension(contentType, disposition, originalFilename) {
  const fromName = (value) => {
    const match = /\.([a-z0-9]{2,5})$/i.exec(value || '');
    return match ? match[1].toLowerCase() : '';
  };
  const cd = disposition || '';
  let ext = '';
  const star = /filename\*=UTF-8''([^;]+)/i.exec(cd);
  const plain = /filename="?([^";]+)"?/i.exec(cd);
  if (star) {
    try { ext = fromName(decodeURIComponent(star[1])); } catch { ext = ''; }
  }
  if (!ext && plain) ext = fromName(plain[1]);
  if (!ext && originalFilename) ext = fromName(originalFilename);
  if (!ext) {
    const ct = (contentType || '').toLowerCase();
    if (ct.includes('mpeg')) ext = 'mp3';
    else if (ct.includes('wav')) ext = 'wav';
    else if (ct.includes('flac')) ext = 'flac';
    else if (ct.includes('ogg')) ext = 'ogg';
    else if (ct.includes('mp4') || ct.includes('m4a')) ext = 'm4a';
    else ext = 'mp3';
  }
  return ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac'].includes(ext) ? ext : 'mp3';
}

// Uses the official Audius download endpoint. Returns saved file info, or null when blocked.
async function saveAudiusDownload(track) {
  const dlUrl = `${AUDIUS_API}/tracks/${encodeURIComponent(track.id)}/download?app_name=${AUDIUS_APP_NAME}`;
  const response = await fetch(dlUrl, {
    redirect: 'follow',
    signal: AbortSignal.timeout(120000)
  });
  if (!response.ok || !response.body) {
    if (response.body) { try { await response.body.cancel(); } catch { /* ignored */ } }
    return null;
  }
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('json') || contentType.includes('text/html')) {
    try { await response.body.cancel(); } catch { /* ignored */ }
    return null;
  }
  const ext = pickExtension(contentType, response.headers.get('content-disposition'), track.orig_filename);
  const fileName = `${safeNamePart(track.user?.name || 'artist')} - ${safeNamePart(track.title || 'track')} (${track.id}).${ext}`;
  ensureLibraryDir();
  const finalPath = path.join(LIBRARY_DIR, fileName);
  const tmpPath = `${finalPath}.part`;

  let bytes = 0;
  const source = Readable.fromWeb(response.body);
  source.on('data', (chunk) => {
    bytes += chunk.length;
    if (bytes > MAX_DOWNLOAD_BYTES) source.destroy(new Error('File too large'));
  });
  try {
    await pipeline(source, fs.createWriteStream(tmpPath));
  } catch {
    try { fs.rmSync(tmpPath, { force: true }); } catch { /* ignored */ }
    return null;
  }
  if (bytes < 2048) {
    try { fs.rmSync(tmpPath, { force: true }); } catch { /* ignored */ }
    return null;
  }
  fs.renameSync(tmpPath, finalPath);
  return { fileName, bytes, ext };
}

async function downloadAudiusTrack(track) {
  const saved = await saveAudiusDownload(track);
  if (!saved) return null;
  const genre = track.genre || 'Audius';
  const secs = Number(track.duration) || 0;
  const entry = {
    id: `local-${track.id}`,
    sourceId: String(track.id),
    title: track.title || 'Untitled Track',
    artist: track.user?.name || 'Audius Artist',
    album: genre,
    language: genre,
    year: track.release_date ? String(track.release_date).slice(0, 4) : 'Audius',
    duration: formatDuration(secs),
    durationSec: secs,
    genre,
    coverUrl: track.artwork?.['480x480'] || track.artwork?.['150x150'] || '',
    audioUrl: `/api/library/stream/${encodeURIComponent(saved.fileName)}`,
    isPopular: false,
    file: saved.fileName,
    sizeBytes: saved.bytes,
    downloadedAt: new Date().toISOString()
  };
  const library = readLibrary().filter((item) => item.sourceId !== entry.sourceId);
  library.push(entry);
  writeLibrary(library);
  return entry;
}

class DownloadError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function downloadByQuery(query) {
  const rows = await audiusGet('/tracks/search', { query, limit: 25 });
  const candidates = rows.filter((track) => isPlayable(track) && track.is_downloadable === true && !track.is_stream_gated);
  if (!candidates.length) {
    throw new DownloadError('No downloadable song found for that name. Audius only lets Echo save some songs.', 404);
  }
  for (const track of candidates.slice(0, DOWNLOAD_ATTEMPTS)) {
    const existing = readLibrary().find((item) => item.sourceId === String(track.id));
    if (existing && fs.existsSync(path.join(LIBRARY_DIR, existing.file))) {
      return { track: localTrackPublic(existing), alreadyExists: true };
    }
    const entry = await downloadAudiusTrack(track);
    if (entry) return { track: localTrackPublic(entry), alreadyExists: false };
  }
  throw new DownloadError('Audius did not allow the download for these results. Try another song name or artist.', 404);
}

function serveLocalAudio(req, res, fileName) {
  const entry = readLibrary().find((item) => item.file === fileName);
  if (!entry) return sendJson(res, 404, { error: 'Saved song not found' });
  const filePath = path.join(LIBRARY_DIR, entry.file);
  if (!filePath.startsWith(LIBRARY_DIR + path.sep) || !fs.existsSync(filePath)) {
    return sendJson(res, 404, { error: 'Saved song file is missing' });
  }
  const stat = fs.statSync(filePath);
  const total = stat.size;
  const ext = path.extname(filePath).toLowerCase();
  const type = AUDIO_TYPES[ext] || 'application/octet-stream';
  const range = req.headers.range;

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      return res.end();
    }
    let start = match[1] === '' ? null : Number(match[1]);
    let end = match[2] === '' ? null : Number(match[2]);
    if (start === null && end === null) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      return res.end();
    }
    if (start === null) { start = Math.max(0, total - end); end = total - 1; }
    else if (end === null || end >= total) end = total - 1;
    if (start > end || start >= total) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      return res.end();
    }
    res.writeHead(206, {
      'Content-Type': type,
      'Content-Length': end - start + 1,
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    });
    return fs.createReadStream(filePath, { start, end }).pipe(res);
  }

  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': total,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=3600',
    'X-Content-Type-Options': 'nosniff'
  });
  return fs.createReadStream(filePath).pipe(res);
}

/* ---------- User uploads (own music files stored on this computer) ---------- */

async function saveUpload(req, url) {
  const rawName = String(url.searchParams.get('name') || '').trim();
  const original = path.basename(rawName.replace(/\\/g, '/'));
  const ext = path.extname(original).toLowerCase();
  if (!AUDIO_TYPES[ext]) {
    throw new DownloadError('Use an audio file: mp3, wav, flac, ogg, m4a, or aac.', 400);
  }
  const base = original.slice(0, -ext.length).trim();
  const parts = base.split(/\s+[-\u2013]\s+/);
  let artist = 'My Music';
  let title = base;
  if (parts.length >= 2) {
    artist = parts[0].trim() || 'My Music';
    title = parts.slice(1).join(' - ').trim();
  }
  if (!title) title = 'Untitled Track';
  const durationSec = Math.max(0, Number(url.searchParams.get('duration')) || 0);
  const id = `upload-${crypto.randomBytes(4).toString('hex')}`;
  const fileName = `${safeNamePart(artist)} - ${safeNamePart(title)} (${id}).${ext.slice(1)}`;
  ensureLibraryDir();
  const finalPath = path.join(LIBRARY_DIR, fileName);
  const tmpPath = `${finalPath}.part`;
  let bytes = 0;
  const out = fs.createWriteStream(tmpPath);
  try {
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > MAX_DOWNLOAD_BYTES) throw new DownloadError('File is too large. The limit is 200 MB.', 413);
      if (!out.write(chunk)) await new Promise((resolve) => out.once('drain', resolve));
    }
    await new Promise((resolve, reject) => { out.on('error', reject); out.end(resolve); });
  } catch (error) {
    out.destroy();
    try { fs.rmSync(tmpPath, { force: true }); } catch { /* ignored */ }
    throw error;
  }
  if (bytes < 2048) {
    try { fs.rmSync(tmpPath, { force: true }); } catch { /* ignored */ }
    throw new DownloadError('File is empty or too small.', 400);
  }
  fs.renameSync(tmpPath, finalPath);
  const entry = {
    id,
    sourceId: id,
    title,
    artist,
    album: 'My Music',
    language: 'My Music',
    year: String(new Date().getFullYear()),
    duration: formatDuration(durationSec),
    durationSec,
    genre: 'My Music',
    coverUrl: '',
    audioUrl: `/api/library/stream/${encodeURIComponent(fileName)}`,
    isPopular: false,
    file: fileName,
    sizeBytes: bytes,
    downloadedAt: new Date().toISOString()
  };
  const library = readLibrary();
  library.push(entry);
  writeLibrary(library);
  return localTrackPublic(entry);
}

/* ---------- HTTP helpers ---------- */

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin'
  });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req, limit = 4096) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new DownloadError('Request is too large', 400);
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new DownloadError('Invalid request', 400);
  }
}

function isAuthorized(req) {
  if (!ECHO_PASSWORD) return true;
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ')) return false;
  const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  const index = decoded.indexOf(':');
  const pass = index >= 0 ? decoded.slice(index + 1) : '';
  const given = Buffer.from(pass);
  const expected = Buffer.from(ECHO_PASSWORD);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

async function proxyStream(req, res, id) {
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return sendJson(res, 400, { error: 'Invalid track id' });
  }
  const headers = {};
  if (req.headers.range) headers.Range = req.headers.range;
  const streamUrl = `${AUDIUS_API}/tracks/${encodeURIComponent(id)}/stream?app_name=${AUDIUS_APP_NAME}`;
  const upstream = await fetch(streamUrl, {
    headers,
    redirect: 'follow',
    signal: AbortSignal.timeout(30000)
  });
  if (!upstream.ok || !upstream.body) {
    return sendJson(res, upstream.status === 404 ? 404 : 502, { error: 'Stream unavailable' });
  }
  const outHeaders = {
    'Content-Type': upstream.headers.get('content-type') || 'audio/mpeg',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=0, no-store',
    'X-Content-Type-Options': 'nosniff'
  };
  const length = upstream.headers.get('content-length');
  const contentRange = upstream.headers.get('content-range');
  if (length) outHeaders['Content-Length'] = length;
  if (contentRange) outHeaders['Content-Range'] = contentRange;
  res.writeHead(upstream.status === 206 ? 206 : 200, outHeaders);
  const body = Readable.fromWeb(upstream.body);
  body.on('error', () => res.destroy());
  res.on('close', () => { body.destroy(); });
  body.pipe(res);
}

const server = http.createServer(async (req, res) => {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() || 'http';
  const origin = `${proto}://${req.headers.host}`;
  const url = new URL(req.url || '/', origin);

  if (url.pathname !== '/api/health' && !isAuthorized(req)) {
    res.writeHead(401, {
      'WWW-Authenticate': 'Basic realm="Echo", charset="UTF-8"',
      'Content-Type': 'text/plain; charset=utf-8'
    });
    return res.end('Password required');
  }

  try {
    if (req.method === 'GET' && url.pathname === '/api/health') {
      let tracks = trendingCache.tracks.length;
      try { tracks = (await getTrending()).length; } catch { /* report cached count */ }
      return sendJson(res, 200, {
        ok: true,
        service: 'echo-audius-backend',
        source: 'audius',
        tracks,
        library: readLibrary().length
      });
    }

    if (req.method === 'GET' && url.pathname === '/api/status') {
      let tracks = [];
      try { tracks = await getTrending(); } catch { /* report empty list */ }
      const genres = [...new Set(tracks.map((track) => track.genre))];
      return sendJson(res, 200, {
        source: 'audius',
        tracks: tracks.length,
        library: readLibrary().length,
        genres,
        lastScan,
        message: tracks.length ? 'Connected to Audius online catalog.' : 'Online catalog is empty or unavailable.'
      });
    }

    if (req.method === 'POST' && url.pathname === '/api/rescan') {
      const tracks = await getTrending(true);
      return sendJson(res, 200, { ok: true, tracks: tracks.length, lastScan });
    }

    if (req.method === 'GET' && url.pathname === '/api/catalog') {
      const tracks = await getTrending();
      return sendJson(res, 200, { tracks });
    }

    if (req.method === 'GET' && url.pathname === '/api/search') {
      const q = (url.searchParams.get('q') || '').trim();
      if (!q) return sendJson(res, 200, { tracks: [] });
      const tracks = await searchTracks(q.slice(0, 100));
      return sendJson(res, 200, { tracks });
    }

    if (req.method === 'GET' && url.pathname.startsWith('/api/stream/')) {
      const id = decodeURIComponent(url.pathname.slice('/api/stream/'.length));
      return await proxyStream(req, res, id);
    }

    if (req.method === 'GET' && url.pathname === '/api/library') {
      return sendJson(res, 200, { tracks: readLibrary().map(localTrackPublic) });
    }

    if (req.method === 'POST' && url.pathname === '/api/library/download') {
      const body = await readJsonBody(req);
      const query = String(body.query || '').trim();
      if (!query) return sendJson(res, 400, { error: 'Type a song name first.' });
      const result = await downloadByQuery(query.slice(0, 120));
      return sendJson(res, 200, { ok: true, track: result.track, alreadyExists: result.alreadyExists });
    }

    if (req.method === 'POST' && url.pathname === '/api/library/upload') {
      const track = await saveUpload(req, url);
      return sendJson(res, 200, { ok: true, track });
    }

    if (req.method === 'GET' && url.pathname.startsWith('/api/library/stream/')) {
      const fileName = decodeURIComponent(url.pathname.slice('/api/library/stream/'.length));
      return serveLocalAudio(req, res, fileName);
    }

    if (req.method === 'GET' && url.pathname === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`);
    }

    if (req.method === 'GET' && url.pathname === '/sitemap.xml') {
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      return res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${origin}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>\n`);
    }
  } catch (error) {
    if (!res.headersSent) {
      if (error instanceof DownloadError) {
        return sendJson(res, error.status, { error: error.message });
      }
      const isAudius = error instanceof Error && /Audius request failed/.test(error.message);
      return sendJson(res, isAudius ? 502 : 500, {
        error: isAudius
          ? 'Online music service is not reachable. Check the internet connection.'
          : 'Something went wrong. Try again.'
      });
    }
    res.destroy();
    return;
  }

  const dist = path.join(__dirname, 'dist');
  const requested = url.pathname === '/' ? '/index.html' : url.pathname;
  const safePath = path.normalize(path.join(dist, requested));
  const target = safePath.startsWith(dist + path.sep) || safePath === path.join(dist, 'index.html')
    ? safePath
    : path.join(dist, 'index.html');
  const fallback = path.join(dist, 'index.html');
  const file = fs.existsSync(target) && fs.statSync(target).isFile() ? target : fallback;

  if (fs.existsSync(file)) {
    const ext = path.extname(file).toLowerCase();
    const types = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.woff2': 'font/woff2',
      '.txt': 'text/plain; charset=utf-8',
      '.xml': 'application/xml; charset=utf-8'
    };
    res.writeHead(200, {
      'Content-Type': types[ext] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    return fs.createReadStream(file).pipe(res);
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Build not found. Run npm run build first.');
});

server.listen(PORT, () => {
  console.log(`ECHO online music backend running at http://localhost:${PORT}`);
  console.log(`Music source: Audius online catalog. Saved library: ${LIBRARY_DIR}`);
});
