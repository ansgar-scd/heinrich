import fs from 'node:fs';
import path from 'node:path';
import {
  parseTikTokPost,
  assignRematchGroups,
  canonicalSongKey,
} from './lib/parser.mjs';
import { lookupItunesTrack } from './lib/itunes.mjs';
import { enrichBatchWithGemini, loadEnvFile } from './lib/gemini.mjs';
import { buildAggregations } from './lib/aggregate.mjs';

const ROOT = process.cwd();
const ARCHIVE_PATH = path.join(ROOT, 'src/data/archive.generated.json');
const RECOMS_PATH = path.join(ROOT, 'src/data/recommendations.generated.json');

async function fetchApifyDatasetItems() {
  const token = process.env.APIFY_TOKEN;
  if (!token) {
    throw new Error('APIFY_TOKEN is not set. Aborting sync safely.');
  }

  let datasetId = process.env.APIFY_DATASET_ID;
  const actorId = process.env.APIFY_ACTOR_ID || 'clockworks~tiktok-data-extractor';

  // If no explicit datasetId from webhook payload, fetch latest succeeded run's defaultDatasetId
  if (!datasetId) {
    const runsUrl = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/runs?token=${encodeURIComponent(token)}&status=SUCCEEDED&desc=1&limit=1`;
    const runsRes = await fetch(runsUrl, { signal: AbortSignal.timeout(15000) });
    if (!runsRes.ok) {
      throw new Error(`Apify runs lookup failed with HTTP ${runsRes.status}`);
    }
    const runsJson = await runsRes.json();
    datasetId = runsJson?.data?.items?.[0]?.defaultDatasetId;
    if (!datasetId) {
      throw new Error('No succeeded Apify dataset found. Aborting safely.');
    }
  }

  const itemsUrl = `https://api.apify.com/v2/datasets/${encodeURIComponent(datasetId)}/items?token=${encodeURIComponent(token)}&format=json&clean=true`;
  const itemsRes = await fetch(itemsUrl, { signal: AbortSignal.timeout(30000) });
  if (!itemsRes.ok) {
    throw new Error(`Apify dataset fetch failed with HTTP ${itemsRes.status}`);
  }
  const items = await itemsRes.json();
  if (!Array.isArray(items)) {
    throw new Error('Apify dataset did not return a JSON array. Aborting safely.');
  }
  return items;
}

async function main() {
  loadEnvFile();

  console.log('Fetching latest Apify rolling-window dataset...');
  const scrapedItems = await fetchApifyDatasetItems();

  // HARD FAIL-SAFE: abort without modifying anything if Apify returns < 5 items
  if (scrapedItems.length < 5) {
    console.error(`FAIL-SAFE TRIGGERED: Apify returned only ${scrapedItems.length} items (< 5). Aborting without commit.`);
    process.exit(1);
  }
  console.log(`Received ${scrapedItems.length} items from Apify.`);

  if (!fs.existsSync(ARCHIVE_PATH)) {
    throw new Error(`Existing archive not found at ${ARCHIVE_PATH}. Run npm run data:build first.`);
  }
  const existingArchive = JSON.parse(fs.readFileSync(ARCHIVE_PATH, 'utf8'));
  const existingById = new Map(existingArchive.posts.map((p) => [p.videoId, p]));

  const newlyAdded = [];
  let updatedMetricsCount = 0;

  for (const raw of scrapedItems) {
    const parsed = parseTikTokPost(raw);
    const existing = existingById.get(parsed.videoId);

    if (existing) {
      // Idempotent merge: refresh performance metrics only, keep curated metadata & local cover
      existing.metrics = parsed.metrics;
      if (parsed.tiktokUrl) existing.tiktokUrl = parsed.tiktokUrl;
      updatedMetricsCount++;
    } else {
      existingById.set(parsed.videoId, parsed);
      newlyAdded.push(parsed);
    }
  }

  console.log(`Merged: ${updatedMetricsCount} existing posts refreshed, ${newlyAdded.length} new posts discovered.`);

  // Stage 2: Batched Gemini enrichment (max 10 per request) for new posts + previously deferred posts
  const allPosts = [...existingById.values()];
  const toEnrich = allPosts.filter((p) => p.needsEnrichment || newlyAdded.includes(p));

  if (toEnrich.length > 0 && process.env.GEMINI_API_KEY) {
    console.log(`Enriching ${toEnrich.length} posts with Gemini 2.5 Flash-Lite (batches of 10)...`);
    for (let i = 0; i < toEnrich.length; i += 10) {
      const batch = toEnrich.slice(i, i + 10);
      const res = await enrichBatchWithGemini(batch);
      if (res.rateLimited) {
        console.warn('Gemini returned 429 — marking remaining items with needsEnrichment: true for next sync.');
        for (const p of toEnrich.slice(i)) p.needsEnrichment = true;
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
            if (!p.releaseYear && hit.releaseYear) p.releaseYear = hit.releaseYear;
            p.subGenre = hit.subGenre;
            p.mood = hit.mood;
            p.isChristmas = p.isChristmas || hit.subGenre === 'Weihnachten';
            p.canonicalKey = canonicalSongKey(p.artist, p.title);
            p.needsEnrichment = false;
          }
        }
      }
    }
  }

  // Stage 3: iTunes lookup + local .webp cover download for new posts or posts missing cover
  const needCover = allPosts.filter((p) => !p.coverPath || newlyAdded.includes(p));
  for (const p of needCover) {
    const info = await lookupItunesTrack(p.artist, p.title, p.canonicalKey);
    if (info) {
      p.coverPath = info.coverPath || p.coverPath;
      p.dominantColor = info.dominantColor || p.dominantColor;
      p.previewUrl = info.previewUrl || p.previewUrl;
      p.itunesTrackUrl = info.itunesTrackUrl || p.itunesTrackUrl;
      if (!p.releaseYear && info.itunesReleaseYear) p.releaseYear = info.itunesReleaseYear;
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  assignRematchGroups(allPosts);
  allPosts.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  const aggregations = buildAggregations(allPosts);
  fs.writeFileSync(
    ARCHIVE_PATH,
    JSON.stringify({ ...aggregations, posts: allPosts }, null, 2),
    'utf8'
  );

  // Re-run live recommendation cross-match
  if (fs.existsSync(RECOMS_PATH)) {
    const recomsData = JSON.parse(fs.readFileSync(RECOMS_PATH, 'utf8'));
    const archiveByKey = new Map();
    for (const p of allPosts) {
      if (!archiveByKey.has(p.canonicalKey)) archiveByKey.set(p.canonicalKey, p);
    }
    let matchedCount = 0;
    for (const r of recomsData.items || []) {
      const hit = archiveByKey.get(r.canonicalKey);
      if (hit) {
        r.matchedVideoId = hit.videoId;
        matchedCount++;
      } else {
        r.matchedVideoId = null;
      }
    }
    recomsData.generatedAt = new Date().toISOString();
    recomsData.alreadyPostedCount = matchedCount;
    fs.writeFileSync(RECOMS_PATH, JSON.stringify(recomsData, null, 2), 'utf8');
    console.log(`Updated recommendations cross-match: ${matchedCount} already posted.`);
  }

  console.log('Sync completed cleanly.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
