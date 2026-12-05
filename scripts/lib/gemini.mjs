import fs from 'node:fs';
import path from 'node:path';
import { SUB_GENRES } from './parser.mjs';

export function loadEnvFile() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    // Support both KEY=VALUE and KEY: VALUE
    const m = line.match(/^([A-Z0-9_]+)\s*[:=]\s*(.+)$/);
    if (m) {
      const key = m[1].trim();
      const val = m[2].trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

export async function enrichBatchWithGemini(items) {
  loadEnvFile();
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || items.length === 0) {
    return { ok: false, rateLimited: false, results: new Map() };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payloadItems = items.map((it) => ({
    id: it.videoId || it.id,
    artist: it.artist,
    title: it.title,
    releaseYear: it.releaseYear,
    hashtags: (it.hashtags || []).slice(0, 8),
    excerpt: (it.story || '').slice(0, 260),
  }));

  const prompt = `Du bist ein Musik-Archivar für 1980er-Jahre-Musik.
Klassifiziere jeden Eintrag in genau EINES dieser 9 Sub-Genres:
${SUB_GENRES.map((g) => `- "${g}"`).join('\n')}

Regeln:
1. "Weihnachten" NUR für echte Weihnachts- oder Winterklassiker (z. B. Last Christmas, Driving Home for Christmas, Merry Christmas Everyone, Do They Know It's Christmas, Happy Xmas, Wonderful Christmastime, Stop the Cavalry, The Power of Love von FGTH).
2. Prüfe artist, title und releaseYear (ursprüngliches Erstveröffentlichungsjahr als ganze Zahl, z. B. 1984). Korrigiere offensichtliche Tippfehler oder fehlende Werte.
3. Vergib ein knappes deutsches Mood-Wort (1-2 Wörter, z. B. "Melancholisch", "Euphorisch", "Treibend", "Nostalgisch", "Episch", "Sanft", "Groovig", "Düster").

Eingabe:
${JSON.stringify(payloadItems)}`;

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          items: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                id: { type: 'STRING' },
                artist: { type: 'STRING' },
                title: { type: 'STRING' },
                releaseYear: { type: 'INTEGER' },
                subGenre: { type: 'STRING', enum: SUB_GENRES },
                mood: { type: 'STRING' },
              },
              required: ['id', 'artist', 'title', 'releaseYear', 'subGenre', 'mood'],
            },
          },
        },
        required: ['items'],
      },
    },
  };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25000),
    });

    if (res.status === 429) {
      return { ok: false, rateLimited: true, results: new Map() };
    }
    if (!res.ok) {
      return { ok: false, rateLimited: false, results: new Map(), status: res.status };
    }
    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return { ok: false, rateLimited: false, results: new Map() };
    const parsed = JSON.parse(rawText);
    const map = new Map();
    for (const row of parsed.items || []) {
      if (row.id && SUB_GENRES.includes(row.subGenre)) {
        map.set(String(row.id), row);
      }
    }
    return { ok: true, rateLimited: false, results: map };
  } catch {
    return { ok: false, rateLimited: false, results: new Map() };
  }
}
