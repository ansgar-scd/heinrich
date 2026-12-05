import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { normalizeCanonical } from './parser.mjs';

const COVERS_DIR = path.resolve(process.cwd(), 'public/covers');
const CACHE_PATH = path.resolve(process.cwd(), 'scripts/.track-cache.json');

let itunesCooldownUntil = 0;
let diskCache = null;

function ensureCoversDir() {
  if (!fs.existsSync(COVERS_DIR)) {
    fs.mkdirSync(COVERS_DIR, { recursive: true });
  }
}

export function loadTrackCache() {
  if (diskCache) return diskCache;
  try {
    if (fs.existsSync(CACHE_PATH)) {
      diskCache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
      return diskCache;
    }
  } catch {
    // ignore corrupt cache
  }
  diskCache = {};
  return diskCache;
}

export function saveTrackCache() {
  if (!diskCache) return;
  try {
    fs.writeFileSync(CACHE_PATH, JSON.stringify(diskCache), 'utf8');
  } catch {
    // ignore
  }
}

export function coverFilenameForKey(canonicalKey) {
  const safe = canonicalKey
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return `${safe || 'track'}.webp`;
}

function rgbToHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function scoreCandidate(artistName, trackName, collectionName, hasPreview, normArtist, normTitle) {
  const ca = normalizeCanonical(artistName || '');
  const ct = normalizeCanonical(trackName || '');
  const col = normalizeCanonical(collectionName || '');

  const metaStr = `${artistName} ${trackName} ${collectionName}`;
  if (
    /karaoke|in the style of|made famous|ringtone|lullaby|piano version|8-bit/i.test(metaStr) ||
    (/\btribute\b/i.test(metaStr) && !/\btribute\b/i.test(normTitle))
  ) {
    return -100;
  }

  let score = 0;
  if (ca === normArtist) score += 50;
  else if (ca.includes(normArtist) || normArtist.includes(ca)) score += 30;
  else {
    const aWords = normArtist.split(' ').filter((w) => w.length > 2);
    const hits = aWords.filter((w) => ca.includes(w)).length;
    if (aWords.length > 0) score += Math.round((hits / aWords.length) * 25);
  }

  if (ct === normTitle) score += 50;
  else if (ct.startsWith(normTitle) || normTitle.startsWith(ct)) score += 35;
  else if (ct.includes(normTitle) || normTitle.includes(ct)) score += 25;
  else {
    const tWords = normTitle.split(' ').filter((w) => w.length > 2);
    const hits = tWords.filter((w) => ct.includes(w)).length;
    if (tWords.length > 0) score += Math.round((hits / tWords.length) * 20);
  }

  if (hasPreview) score += 8;
  if (/\blive\b/i.test(trackName || '') && !/\blive\b/i.test(normTitle)) score -= 8;
  if (/greatest hits|best of|essential|remaster/i.test(col)) score += 2;

  return score;
}

async function searchItunes(artist, title, normArtist, normTitle) {
  if (Date.now() < itunesCooldownUntil) return null;
  const cleanQ = `${artist} ${title.replace(/\([^)]*\)/g, '')}`.replace(/\s+/g, ' ').trim();
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQ)}&media=music&entity=song&country=DE&limit=6`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Heinrich80erReplay/1.0' },
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 429 || res.status === 403) {
      // Back off iTunes for 45 seconds and let Deezer cover the burst
      itunesCooldownUntil = Date.now() + 45000;
      return null;
    }
    if (!res.ok) return null;
    const data = await res.json();
    let best = null;
    let bestScore = -999;
    for (const cand of data?.results || []) {
      const s = scoreCandidate(
        cand.artistName,
        cand.trackName,
        cand.collectionName,
        Boolean(cand.previewUrl),
        normArtist,
        normTitle
      );
      if (s > bestScore) {
        bestScore = s;
        best = cand;
      }
    }
    if (!best || bestScore < 20) return null;
    let releaseYear = null;
    if (best.releaseDate) {
      const m = String(best.releaseDate).match(/^(\d{4})/);
      if (m) releaseYear = parseInt(m[1], 10);
    }
    return {
      artworkUrl: (best.artworkUrl100 || '').replace(/100x100bb/i, '600x600bb'),
      previewUrl: best.previewUrl || null,
      trackUrl: best.trackViewUrl || null,
      releaseYear,
    };
  } catch {
    return null;
  }
}

async function searchDeezer(artist, title, normArtist, normTitle) {
  const cleanArtist = artist.split(/&|feat|and/i)[0].trim();
  const cleanTitle = title.replace(/\([^)]*\)/g, '').trim();
  const q = `${cleanArtist} ${cleanTitle}`.replace(/\s+/g, ' ').trim();
  const url = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=6`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return null;
    const data = await res.json();
    let best = null;
    let bestScore = -999;
    for (const cand of data?.data || []) {
      const s = scoreCandidate(
        cand.artist?.name,
        cand.title,
        cand.album?.title,
        Boolean(cand.preview),
        normArtist,
        normTitle
      );
      if (s > bestScore) {
        bestScore = s;
        best = cand;
      }
    }
    if (!best || bestScore < 15) return null;
    return {
      artworkUrl: best.album?.cover_big || best.album?.cover_xl || best.album?.cover_medium || null,
      // Never store expiring Deezer preview URLs (hdnea=exp=...); only permanent Apple iTunes previews are stored
      previewUrl: null,
      trackUrl: best.link || null,
      releaseYear: null,
    };
  } catch {
    return null;
  }
}

export async function lookupItunesTrack(artist, title, canonicalKey) {
  ensureCoversDir();
  const cache = loadTrackCache();
  const filename = coverFilenameForKey(canonicalKey);
  const outPath = path.join(COVERS_DIR, filename);
  const publicPath = `/covers/${filename}`;

  if (cache[canonicalKey] && cache[canonicalKey].coverPath && fs.existsSync(outPath)) {
    return cache[canonicalKey];
  }

  const normArtist = normalizeCanonical(artist);
  const normTitle = normalizeCanonical(title);

  // Primary: Apple iTunes Search API; Fallback on 403/429 cooldown or miss: Deezer public API
  let match = await searchItunes(artist, title, normArtist, normTitle);
  if (!match) {
    match = await searchDeezer(artist, title, normArtist, normTitle);
  }
  if (!match) return null;

  let dominantColor = '#1D1D1F';
  let coverSaved = fs.existsSync(outPath);

  if (!coverSaved && match.artworkUrl) {
    try {
      const imgRes = await fetch(match.artworkUrl, { signal: AbortSignal.timeout(8000) });
      if (imgRes.ok) {
        const buf = Buffer.from(await imgRes.arrayBuffer());
        await sharp(buf)
          .resize(400, 400, { fit: 'cover' })
          .webp({ quality: 82 })
          .toFile(outPath);
        coverSaved = true;
      }
    } catch {
      coverSaved = false;
    }
  }

  if (coverSaved) {
    try {
      const stats = await sharp(outPath).stats();
      const dom = stats.dominant || { r: 30, g: 30, b: 35 };
      dominantColor = rgbToHex(dom.r, dom.g, dom.b);
    } catch {
      dominantColor = '#1D1D1F';
    }
  }

  const result = {
    coverPath: coverSaved ? publicPath : null,
    dominantColor,
    previewUrl: match.previewUrl || null,
    itunesTrackUrl: match.trackUrl || null,
    itunesReleaseYear: match.releaseYear || null,
  };

  cache[canonicalKey] = result;
  return result;
}
