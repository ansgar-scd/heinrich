import fs from 'node:fs';
import path from 'node:path';
import {
  parseTikTokPost,
  assignRematchGroups,
  parseRecommendationsFile,
  canonicalSongKey,
} from './lib/parser.mjs';
import { lookupItunesTrack, saveTrackCache } from './lib/itunes.mjs';
import { enrichBatchWithGemini, loadEnvFile } from './lib/gemini.mjs';
import { buildAggregations } from './lib/aggregate.mjs';

const ROOT = process.cwd();
const SCRAPE_PATH = path.join(ROOT, 'heinrich-scrape-05.12.2026.json');
const SONGS_TXT_PATH = path.join(ROOT, 'songs.txt');
const RECOMS_TXT_PATH = path.join(ROOT, 'song-recoms.txt');
const DATA_DIR = path.join(ROOT, 'src/data');
const ARCHIVE_OUT = path.join(DATA_DIR, 'archive.generated.json');
const RECOMS_OUT = path.join(DATA_DIR, 'recommendations.generated.json');

async function runPool(items, concurrency, worker) {
  let index = 0;
  const results = new Array(items.length);
  const runners = Array.from({ length: concurrency }, async () => {
    while (index < items.length) {
      const i = index++;
      results[i] = await worker(items[i], i);
    }
  });
  await Promise.all(runners);
  return results;
}

async function main() {
  loadEnvFile();
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

  console.log('1/5 Reading source files...');
  const rawScrape = JSON.parse(fs.readFileSync(SCRAPE_PATH, 'utf8'));
  const songsLines = fs.existsSync(SONGS_TXT_PATH)
    ? fs
        .readFileSync(SONGS_TXT_PATH, 'utf8')
        .trim()
        .split(/\r?\n/)
        .map((l) => l.replace(/^\d+\.\s*/, '').trim())
    : [];
  const recomsRaw = fs.existsSync(RECOMS_TXT_PATH)
    ? fs.readFileSync(RECOMS_TXT_PATH, 'utf8')
    : '';

  console.log(`Parsed ${rawScrape.length} scrape items and ${songsLines.length} reference lines.`);

  // Stage 1: Deterministic parsing
  const posts = rawScrape.map((raw, idx) => parseTikTokPost(raw, songsLines[idx] || null));
  const recommendations = parseRecommendationsFile(recomsRaw);
  console.log(`Parsed ${recommendations.length} unique recommendations.`);

  // Stage 2: Optional Gemini enrichment in batches of 15 (if GEMINI_API_KEY is available)
  if (process.env.GEMINI_API_KEY) {
    console.log('2/5 Enriching edge cases & genres with Gemini 2.5 Flash-Lite...');
    // First enrich posts that need enrichment or all posts in batches of 20
    const batchSize = 20;
    let enrichedCount = 0;
    let rateLimited = false;

    for (let i = 0; i < posts.length; i += batchSize) {
      if (rateLimited) break;
      const batch = posts.slice(i, i + batchSize);
      const res = await enrichBatchWithGemini(batch);
      if (res.rateLimited) {
        console.warn('Gemini rate limit (429) hit — keeping deterministic fallback for remaining items.');
        rateLimited = true;
        break;
      }
      if (res.ok) {
        for (const p of batch) {
          const hit = res.results.get(p.videoId);
          if (hit) {
            if (p.needsEnrichment || p.artist === 'Unbekannter Interpret') {
              p.artist = hit.artist;
              p.title = hit.title;
            }
            if (!p.releaseYear && hit.releaseYear) {
              p.releaseYear = hit.releaseYear;
            }
            p.subGenre = hit.subGenre;
            p.mood = hit.mood;
            p.isChristmas = p.isChristmas || hit.subGenre === 'Weihnachten';
            p.canonicalKey = canonicalSongKey(p.artist, p.title);
            p.needsEnrichment = false;
            enrichedCount++;
          }
        }
      } else {
        console.warn(`Gemini batch ${i / batchSize + 1} skipped (status ${res.status || 'err'}), using deterministic fallback.`);
        if (i === 0) {
          // If first call fails (e.g. invalid key format), skip remaining to stay fast
          break;
        }
      }
      await new Promise((r) => setTimeout(r, 350));
    }
    console.log(`Gemini enriched ${enrichedCount}/${posts.length} archive posts.`);

    // Also enrich recommendations if Gemini worked
    if (enrichedCount > 0 && !rateLimited) {
      for (let i = 0; i < recommendations.length; i += 25) {
        const batch = recommendations.slice(i, i + 25);
        const res = await enrichBatchWithGemini(batch);
        if (!res.ok) break;
        for (const rec of batch) {
          const hit = res.results.get(rec.id);
          if (hit) {
            rec.subGenre = hit.subGenre;
            if (!rec.releaseYear && hit.releaseYear) rec.releaseYear = hit.releaseYear;
          }
        }
        await new Promise((r) => setTimeout(r, 350));
      }
    }
  } else {
    console.log('2/5 No GEMINI_API_KEY set — using deterministic parser & classifier.');
  }

  // Assign rematch groups after any artist/title cleanup
  assignRematchGroups(posts);

  // Stage 3: Apple iTunes Search API + local .webp cover download + dominant color
  console.log('3/5 Fetching album covers (.webp) & 30s previews via Apple iTunes Search API...');
  const uniqueSongsToLookup = new Map();
  for (const p of posts) {
    if (!uniqueSongsToLookup.has(p.canonicalKey)) {
      uniqueSongsToLookup.set(p.canonicalKey, { artist: p.artist, title: p.title, key: p.canonicalKey });
    }
  }
  for (const r of recommendations) {
    if (!uniqueSongsToLookup.has(r.canonicalKey)) {
      uniqueSongsToLookup.set(r.canonicalKey, { artist: r.artist, title: r.title, key: r.canonicalKey });
    }
  }

  const lookupList = [...uniqueSongsToLookup.values()];
  const itunesCache = new Map();
  let completed = 0;
  let coverHits = 0;
  let previewHits = 0;

  await runPool(lookupList, 2, async (entry) => {
    const info = await lookupItunesTrack(entry.artist, entry.title, entry.key);
    if (info) {
      itunesCache.set(entry.key, info);
      if (info.coverPath) coverHits++;
      if (info.previewUrl) previewHits++;
    }
    completed++;
    if (completed % 50 === 0 || completed === lookupList.length) {
      saveTrackCache();
      console.log(`  iTunes progress: ${completed}/${lookupList.length} (covers: ${coverHits}, previews: ${previewHits})`);
    }
    // Gentle pacing only when not cached
    await new Promise((r) => setTimeout(r, 110));
  });

  // Apply iTunes metadata to posts
  for (const p of posts) {
    const info = itunesCache.get(p.canonicalKey);
    if (info) {
      p.coverPath = info.coverPath;
      p.dominantColor = info.dominantColor;
      p.previewUrl = info.previewUrl;
      p.itunesTrackUrl = info.itunesTrackUrl;
      if (!p.releaseYear && info.itunesReleaseYear) {
        p.releaseYear = info.itunesReleaseYear;
      }
    }
  }

  // Cross-match recommendations against archive posts
  console.log('4/5 Cross-matching recommendations with archive...');
  const archiveByKey = new Map();
  for (const p of posts) {
    if (!archiveByKey.has(p.canonicalKey)) {
      archiveByKey.set(p.canonicalKey, p);
    }
  }

  let matchedCount = 0;
  for (const r of recommendations) {
    const info = itunesCache.get(r.canonicalKey);
    if (info) {
      r.coverPath = info.coverPath;
      r.dominantColor = info.dominantColor;
      r.previewUrl = info.previewUrl;
      r.itunesTrackUrl = info.itunesTrackUrl;
      if (!r.releaseYear && info.itunesReleaseYear) {
        r.releaseYear = info.itunesReleaseYear;
      }
    }
    const archived = archiveByKey.get(r.canonicalKey);
    if (archived) {
      r.matchedVideoId = archived.videoId;
      if (!r.releaseYear && archived.releaseYear) r.releaseYear = archived.releaseYear;
      if (!r.coverPath && archived.coverPath) r.coverPath = archived.coverPath;
      if (!r.previewUrl && archived.previewUrl) r.previewUrl = archived.previewUrl;
      matchedCount++;
    }
  }
  console.log(`Matched ${matchedCount}/${recommendations.length} recommendation songs already in archive.`);

  // Sort posts newest-first
  posts.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  console.log('5/5 Computing aggregations and writing generated JSON files...');
  const aggregations = buildAggregations(posts);

  fs.writeFileSync(
    ARCHIVE_OUT,
    JSON.stringify({ ...aggregations, posts }, null, 2),
    'utf8'
  );

  fs.writeFileSync(
    RECOMS_OUT,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        total: recommendations.length,
        alreadyPostedCount: matchedCount,
        items: recommendations,
      },
      null,
      2
    ),
    'utf8'
  );

  console.log('Done!');
  console.log(`  Archive: ${ARCHIVE_OUT} (${posts.length} posts, ${aggregations.rematches.length} rematch pairs, ${aggregations.regularArtists.length} regular artists)`);
  console.log(`  Recommendations: ${RECOMS_OUT} (${recommendations.length} songs, ${matchedCount} already posted)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
