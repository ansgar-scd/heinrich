import { SUB_GENRES, normalizeCanonical } from './parser.mjs';

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function getBerlinParts(isoString) {
  const date = new Date(isoString);
  const fmt = new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = {};
  for (const p of fmt.formatToParts(date)) {
    parts[p.type] = p.value;
  }
  const hour = parseInt(parts.hour, 10) % 24;
  return {
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
    monthKey: `${parts.year}-${parts.month}`,
    hour,
  };
}

function detectOpeningFormula(openingSentence) {
  const s = (openingSentence || '').trim();
  if (/^Manche Songs\b/i.test(s)) return 'Manche Songs …';
  if (/^Manchmal\b/i.test(s)) return 'Manchmal …';
  if (/^(?:Dieser|Ein|Eine|Dieses)\s+(?:Bass|Synthesizer|Synth|Song|Intro|Beat|Riff|Melodie|Stimme)/i.test(s)) {
    return 'Dieser Bass / Synth …';
  }
  if (/^Es gibt Songs\b/i.test(s)) return 'Es gibt Songs …';
  if (/^(?:19[789]\d)\b/.test(s)) return 'Jahreszahl-Einstieg (198x …)';
  if (/^Du kennst\b/i.test(s)) return 'Du kennst …';
  if (/^(?:Kaum|Niemand|Fast jeder|Jeder)\b/i.test(s)) return 'Kollektive Erinnerung …';
  return 'Freier Erzähleinstieg';
}

export function buildAggregations(posts) {
  const totalPosts = posts.length;
  const uniqueSongKeys = new Set(posts.map((p) => p.canonicalKey));
  const totalViews = posts.reduce((s, p) => s + p.metrics.views, 0);
  const totalLikes = posts.reduce((s, p) => s + p.metrics.likes, 0);
  const totalShares = posts.reduce((s, p) => s + p.metrics.shares, 0);
  const totalSaves = posts.reduce((s, p) => s + p.metrics.saves, 0);
  const totalComments = posts.reduce((s, p) => s + p.metrics.comments, 0);

  const activeDaysSet = new Set();
  const hourlyCounts = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  const formulaCounts = new Map();
  const monthlyFormula = new Map();

  for (const p of posts) {
    const { dateKey, monthKey, hour } = getBerlinParts(p.publishedAt);
    activeDaysSet.add(dateKey);
    hourlyCounts[hour].count += 1;

    const formula = detectOpeningFormula(p.openingSentence);
    formulaCounts.set(formula, (formulaCounts.get(formula) || 0) + 1);
    if (!monthlyFormula.has(monthKey)) {
      monthlyFormula.set(monthKey, { month: monthKey, total: 0, mancheSongs: 0, freeOrOther: 0 });
    }
    const mf = monthlyFormula.get(monthKey);
    mf.total += 1;
    if (formula === 'Manche Songs …' || formula === 'Manchmal …') mf.mancheSongs += 1;
    else mf.freeOrOther += 1;
  }

  // Deduplicate by canonicalKey for Artist & Year counts (avoiding rematch distortion),
  // while using the best-performing post of a rematch group for representative metrics.
  const uniquePosts = [];
  const seenKeys = new Set();
  const byViewsDesc = [...posts].sort((a, b) => b.metrics.views - a.metrics.views);
  for (const p of byViewsDesc) {
    if (!seenKeys.has(p.canonicalKey)) {
      seenKeys.add(p.canonicalKey);
      uniquePosts.push(p);
    }
  }

  // Medians across all posts
  const medians = {
    views: Math.round(median(posts.map((p) => p.metrics.views))),
    likes: Math.round(median(posts.map((p) => p.metrics.likes))),
    shares: Math.round(median(posts.map((p) => p.metrics.shares))),
    saves: Math.round(median(posts.map((p) => p.metrics.saves))),
    comments: Math.round(median(posts.map((p) => p.metrics.comments))),
    shareRate: +median(posts.map((p) => p.metrics.shareRate)).toFixed(5),
    saveRate: +median(posts.map((p) => p.metrics.saveRate)).toFixed(5),
    commentRate: +median(posts.map((p) => p.metrics.commentRate)).toFixed(5),
    engagementRate: +median(posts.map((p) => p.metrics.engagementRate)).toFixed(5),
  };

  // Decade timeline 1980-1989 + Grenzgänger (<1980 or >1989)
  const decadeYears = [];
  for (let y = 1980; y <= 1989; y++) {
    const yearPosts = uniquePosts.filter((p) => p.releaseYear === y);
    const avgEngagement =
      yearPosts.length > 0
        ? +(yearPosts.reduce((s, p) => s + p.metrics.engagementRate, 0) / yearPosts.length).toFixed(5)
        : 0;
    const avgViews =
      yearPosts.length > 0
        ? Math.round(yearPosts.reduce((s, p) => s + p.metrics.views, 0) / yearPosts.length)
        : 0;
    const topPost = yearPosts.length > 0 ? yearPosts[0] : null;
    decadeYears.push({
      year: y,
      count: yearPosts.length,
      avgEngagement,
      avgViews,
      topVideoId: topPost ? topPost.videoId : null,
      videoIds: yearPosts.slice(0, 12).map((p) => p.videoId),
    });
  }

  const borderCrosserPosts = uniquePosts.filter(
    (p) => p.releaseYear && (p.releaseYear < 1980 || p.releaseYear > 1989)
  );

  // Strongest 80s year: Heinrich's choice (most songs) vs Community Echo (highest avg engagement)
  const topYearByCount = [...decadeYears].sort((a, b) => b.count - a.count)[0];
  const topYearByEcho = [...decadeYears]
    .filter((y) => y.count >= 5)
    .sort((a, b) => b.avgEngagement - a.avgEngagement)[0] || topYearByCount;

  // Most shared goosebumps moment (min 1000 views for shareRate, plus absolute top shares)
  const qualifiedForRates = posts.filter((p) => p.metrics.views >= 1000);
  const topSharedPost =
    [...(qualifiedForRates.length ? qualifiedForRates : posts)].sort(
      (a, b) => b.metrics.shares - a.metrics.shares
    )[0] || posts[0];

  // Rematch groups
  const rematchMap = new Map();
  for (const p of posts) {
    if (p.rematchGroupId) {
      if (!rematchMap.has(p.rematchGroupId)) rematchMap.set(p.rematchGroupId, []);
      rematchMap.get(p.rematchGroupId).push(p);
    }
  }
  const rematches = [];
  for (const [groupId, list] of rematchMap.entries()) {
    list.sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime());
    const first = list[0];
    const second = list[list.length - 1];
    const viewsMultiplier =
      first.metrics.views > 0 ? +(second.metrics.views / first.metrics.views).toFixed(2) : 1;
    rematches.push({
      groupId,
      artist: first.artist,
      title: first.title,
      coverPath: first.coverPath || second.coverPath,
      previewUrl: first.previewUrl || second.previewUrl,
      videoIds: list.map((x) => x.videoId),
      viewsMultiplier,
    });
  }
  rematches.sort((a, b) => Math.max(b.viewsMultiplier, 1 / (b.viewsMultiplier || 1)) - Math.max(a.viewsMultiplier, 1 / (a.viewsMultiplier || 1)));

  // Stammgäste (artists with >= 3 unique songs)
  const artistGroups = new Map();
  for (const p of uniquePosts) {
    // Primary artist before feat./& for grouping solo+collab cleanly when identical
    const key = normalizeCanonical(p.artist);
    if (!artistGroups.has(key)) {
      artistGroups.set(key, { artist: p.artist, posts: [] });
    }
    artistGroups.get(key).posts.push(p);
  }
  const regularArtists = [...artistGroups.values()]
    .filter((g) => g.posts.length >= 3)
    .map((g) => ({
      artist: g.artist,
      count: g.posts.length,
      totalViews: g.posts.reduce((s, p) => s + p.metrics.views, 0),
      videoIds: g.posts.map((p) => p.videoId),
      covers: g.posts
        .map((p) => p.coverPath)
        .filter(Boolean)
        .slice(0, 3),
    }))
    .sort((a, b) => b.count - a.count || b.totalViews - a.totalViews);

  // Klangfarben (Sub-genre distribution over unique songs)
  const genreCounts = new Map(SUB_GENRES.map((g) => [g, 0]));
  for (const p of uniquePosts) {
    const g = SUB_GENRES.includes(p.subGenre) ? p.subGenre : 'Pop & Soundtrack';
    genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
  }
  const genres = SUB_GENRES.map((name) => ({
    name,
    count: genreCounts.get(name) || 0,
    percentage: uniquePosts.length > 0 ? +(((genreCounts.get(name) || 0) / uniquePosts.length) * 100).toFixed(1) : 0,
  })).sort((a, b) => b.count - a.count);

  // Christmas special posts
  const christmasVideoIds = uniquePosts.filter((p) => p.isChristmas || p.subGenre === 'Weihnachten').map((p) => p.videoId);

  // Opening formulas sorted
  const openingFormulas = [...formulaCounts.entries()]
    .map(([label, count]) => ({
      label,
      count,
      percentage: totalPosts > 0 ? +((count / totalPosts) * 100).toFixed(1) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const monthlyStyle = [...monthlyFormula.values()].sort((a, b) => a.month.localeCompare(b.month));

  // Night owl share (22:00 - 05:59 Europe/Berlin)
  const nightCount = hourlyCounts
    .filter((h) => h.hour >= 22 || h.hour <= 5)
    .reduce((s, h) => s + h.count, 0);
  const peakHour = [...hourlyCounts].sort((a, b) => b.count - a.count)[0];

  const sortedDates = posts.map((p) => p.publishedAt).sort();

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      totalPosts,
      uniqueSongs: uniqueSongKeys.size,
      activeDays: activeDaysSet.size,
      firstPostAt: sortedDates[0] || null,
      lastPostAt: sortedDates[sortedDates.length - 1] || null,
      totalViews,
      totalLikes,
      totalShares,
      totalSaves,
      totalComments,
    },
    medians,
    replayHighlights: {
      topYearByCount,
      topYearByEcho,
      topSharedVideoId: topSharedPost?.videoId || null,
    },
    decadeTimeline: decadeYears,
    borderCrosserVideoIds: borderCrosserPosts.map((p) => p.videoId),
    rematches,
    regularArtists,
    genres,
    creatorDna: {
      hourlyActivity: hourlyCounts,
      peakHour: peakHour.hour,
      nightOwlPercent: totalPosts > 0 ? Math.round((nightCount / totalPosts) * 100) : 0,
      openingFormulas,
      monthlyStyle,
    },
    christmasVideoIds,
  };
}
