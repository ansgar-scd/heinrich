export interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

function normStr(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreMatch(
  artistName: string,
  trackName: string,
  collectionName: string,
  normArtist: string,
  normTitle: string
): number {
  const combined = `${artistName} ${trackName} ${collectionName}`;
  if (
    /karaoke|in the style of|made famous|sound-a-like|ringtone|lullaby|piano version|8-bit/i.test(
      combined
    ) ||
    (/\btribute\b/i.test(combined) && !/\btribute\b/i.test(normTitle))
  ) {
    return -100;
  }

  const ca = normStr(artistName);
  const ct = normStr(trackName);
  let score = 0;

  if (ca === normArtist) score += 50;
  else if (ca.includes(normArtist) || normArtist.includes(ca)) score += 32;
  else {
    const aWords = normArtist.split(' ').filter((w) => w.length > 1);
    const hits = aWords.filter((w) => ca.includes(w)).length;
    if (aWords.length > 0) score += Math.round((hits / aWords.length) * 28);
  }

  if (ct === normTitle) score += 50;
  else if (ct.startsWith(normTitle) || normTitle.startsWith(ct)) score += 36;
  else if (ct.includes(normTitle) || normTitle.includes(ct)) score += 28;
  else {
    const tWords = normTitle.split(' ').filter((w) => w.length > 2);
    const hits = tWords.filter((w) => ct.includes(w)).length;
    if (tWords.length > 0) score += Math.round((hits / tWords.length) * 24);
  }

  if (/\blive\b/i.test(trackName) && !/\blive\b/i.test(normTitle)) score -= 8;
  return score;
}

async function resolveFromItunes(
  artist: string,
  title: string,
  normArtist: string,
  normTitle: string
): Promise<string | null> {
  const cleanTitle = title.replace(/\([^)]*\)/g, '').trim();
  const q = `${artist} ${cleanTitle || title}`.replace(/\s+/g, ' ').trim();
  for (const country of ['DE', 'US']) {
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
        q
      )}&media=music&entity=song&country=${country}&limit=6`;
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Heinrich80erReplay/1.0' },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        results?: Array<{
          artistName?: string;
          trackName?: string;
          collectionName?: string;
          previewUrl?: string;
        }>;
      };

      let bestUrl: string | null = null;
      let bestScore = -999;
      for (const item of data.results || []) {
        if (!item.previewUrl) continue;
        const s = scoreMatch(
          item.artistName || '',
          item.trackName || '',
          item.collectionName || '',
          normArtist,
          normTitle
        );
        if (s > bestScore) {
          bestScore = s;
          bestUrl = item.previewUrl;
        }
      }
      // Require solid artist + title match so we don't return a wrong cover artist (like Zucchero for Ph.D.)
      if (bestUrl && bestScore >= 55) return bestUrl;
    } catch {
      // try next country
    }
  }
  return null;
}

async function resolveFromDeezer(
  artist: string,
  title: string,
  normArtist: string,
  normTitle: string
): Promise<string | null> {
  const cleanArtist = artist.split(/\s*(?:&|feat\.?|ft\.?|and|und)\s*/i)[0].trim();
  const cleanTitle = title.replace(/\([^)]*\)/g, '').trim();
  const queries = [`${artist} ${title}`, `${cleanArtist} ${cleanTitle}`];

  for (const q of queries) {
    try {
      const url = `https://api.deezer.com/search?q=${encodeURIComponent(q.trim())}&limit=8`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = (await res.json()) as {
        data?: Array<{
          title?: string;
          preview?: string;
          artist?: { name?: string };
          album?: { title?: string };
        }>;
      };

      let bestUrl: string | null = null;
      let bestScore = -999;
      for (const item of data.data || []) {
        if (!item.preview) continue;
        const s = scoreMatch(
          item.artist?.name || '',
          item.title || '',
          item.album?.title || '',
          normArtist,
          normTitle
        );
        if (s > bestScore) {
          bestScore = s;
          bestUrl = item.preview;
        }
      }
      if (bestUrl && bestScore >= 35) return bestUrl;
    } catch {
      // try next query
    }
  }
  return null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/preview') {
      const artist = (url.searchParams.get('artist') || '').trim();
      const title = (url.searchParams.get('title') || '').trim();

      if (!artist && !title) {
        return new Response('Missing artist or title', { status: 400 });
      }

      const normArtist = normStr(artist);
      const normTitle = normStr(title);

      // 1. Try Apple iTunes (strict match), 2. Fall back to fresh Deezer preview (covers rare 80s tracks like Ph.D.)
      const audioUrl =
        (await resolveFromItunes(artist, title, normArtist, normTitle)) ||
        (await resolveFromDeezer(artist, title, normArtist, normTitle));

      if (!audioUrl) {
        return new Response('Preview not found', { status: 404 });
      }

      return new Response(null, {
        status: 302,
        headers: {
          Location: audioUrl,
          'Cache-Control': 'public, max-age=300',
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
