// Deterministic parser, text sanitizer, canonicalizer, and fallback genre classifier

export const SUB_GENRES = [
  'Synthpop & New Wave',
  'Rock & Powerballade',
  'Soul, Funk & Boogie',
  'Italo Disco',
  'NDW & Deutsch',
  'Dark Wave',
  'Old School Hip-Hop',
  'Pop & Soundtrack',
  'Weihnachten',
];

const GENERIC_HASHTAGS = new Set([
  '80erikonen',
  '80smusic',
  '80er',
  'musikgeschichte',
  '80s',
  'heinrich',
  'heinrich80er',
  'retro',
  'nostalgie',
  'fyp',
  'foryou',
  'foryoupage',
  'viral',
  'musik',
  'music',
  'oldies',
  '80erjahre',
  '80erhits',
  '80ersongs',
  '80sclassics',
  'klassiker',
  'flashback',
  'throwback',
  'storytime',
  'songstory',
  'songgeschichte',
  'geschichte',
  'erinnerungen',
  'childhoodmemories',
  '80svibes',
  '80spop',
  'popmusik',
  'welthit',
  'hit',
  'hits',
  'soundtrackder80er',
  '80erfeeling',
  'gänsehaut',
  'gaensehaut',
]);

const LEAKED_SOURCE_RE =
  /\s*\((?:Wikipedia|The Guardian|Guardian|YouTube|Songwriting Magazine|BLABBERMOUTH\.NET|Blabbermouth|Rolling Stone|Discogs|AllMusic|Billboard(?:\s+Hot\s+100)?|NME|Pitchfork|BBC|MTV|Laut\.de|Der Spiegel|Spiegel|Stern|Die Zeit|Genius|Songfacts|Reddit|IMDb|Variety|Ultimate Classic Rock|Classic Rock|American Songwriter|Louder|Far Out Magazine|UDiscoverMusic|uDiscover Music|Smooth Radio|Smooth|MusicRadar|Sound On Sound|Stereo|Musikexpress|PopMatters|Consequence|Paste Magazine|Q Magazine|Mojo|Uncut|Kerrang!|Metal Hammer|Smash Hits|Bravo|Quelle:[^)]+)\)/gi;

export function extractVideoId(item) {
  if (item.id && String(item.id).length > 5) return String(item.id);
  const url = item.webVideoUrl || item.url || '';
  const m = url.match(/\/video\/(\d+)/);
  if (m) return m[1];
  // Fallback deterministic hash
  const basis = `${item.createTimeISO || ''}-${(item.text || '').slice(0, 60)}`;
  let hash = 0;
  for (let i = 0; i < basis.length; i++) {
    hash = (hash * 31 + basis.charCodeAt(i)) >>> 0;
  }
  return `vid_${hash}`;
}

export function normalizeCanonical(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(feat\.?|ft\.?|featuring|and|und|with|&)\b/g, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/['’`´"„“”\-–—.,!?:;/\\]/g, ' ')
    .replace(/^the\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function canonicalSongKey(artist, title) {
  let a = normalizeCanonical(artist);
  let t = normalizeCanonical(title);
  // Common artist aliases
  const artistAliases = {
    'orchestral manoeuvres in the dark': 'omd',
    'c c catch': 'cc catch',
    'mike the mechanics': 'mike and the mechanics',
    'daryl hall john oates': 'hall oates',
    'hall oates': 'hall oates',
    'guns n roses': 'guns n roses',
    'shakin stevens': 'shakin stevens',
    'alexander o neal': 'alexander oneal',
    'terence trent d arby': 'terence trent darby',
    'peter schilling': 'peter schilling',
  };
  if (artistAliases[a]) a = artistAliases[a];
  return `${a}::${t}`;
}

export function normalizeArtistDisplay(artist) {
  return (artist || '')
    .replace(/[\u2060\u200B\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeStoryText(rawText) {
  if (!rawText) return '';
  let text = rawText
    .replace(/[\u2060\u200B\uFEFF\u00AD]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  // Remove emoji footer block (🎵 ... 📀 ... 📅 ...) and everything after it
  const footerIdx = text.search(/\n\s*🎵/);
  if (footerIdx !== -1) {
    text = text.slice(0, footerIdx);
  } else {
    // Also handle inline or standalone footer lines
    text = text
      .replace(/^🎵[^\n]*$/gm, '')
      .replace(/^📀[^\n]*$/gm, '')
      .replace(/^📅[^\n]*$/gm, '');
  }

  // Remove broken hashtag lines at the end (e.g., #8#80erIkonenT#..., ##80er##Yazoo..., #80erIkonen #...)
  const lines = text.split('\n');
  while (lines.length > 0) {
    const last = lines[lines.length - 1].trim();
    if (
      last === '' ||
      /^#+/.test(last) ||
      (last.includes('#') && (last.match(/#/g) || []).length >= 2 && last.length < 300)
    ) {
      lines.pop();
    } else {
      break;
    }
  }
  text = lines.join('\n');

  // Remove trailing inline hashtag tails on the last line
  text = text.replace(/\s+(?:#[\wÄÖÜäöüß]+(?:\s*#[\wÄÖÜäöüß]*)*)+$/g, '');

  // Remove leaked source citations like (Wikipedia), (The Guardian), etc.
  text = text.replace(LEAKED_SOURCE_RE, '');

  // Clean up double spaces and excessive blank lines
  text = text
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/ ([.,!?;:])/g, '$1')
    .trim();

  return text;
}

export function extractPrimaryYear(yearStr, storyText) {
  if (yearStr) {
    const m = String(yearStr).match(/\b(19[5-9]\d|20[0-2]\d)\b/);
    if (m) return parseInt(m[1], 10);
  }
  if (storyText) {
    // Look for 197x/198x/199x mentioned early in the story
    const m = storyText.match(/\b(197\d|198\d|199[0-3])\b/);
    if (m) return parseInt(m[1], 10);
  }
  return null;
}

export function cleanHashtags(rawHashtags) {
  if (!Array.isArray(rawHashtags)) return [];
  const seen = new Set();
  const out = [];
  for (const h of rawHashtags) {
    const name = (typeof h === 'string' ? h : h?.name || '')
      .replace(/^#/, '')
      .trim()
      .toLowerCase();
    if (!name || GENERIC_HASHTAGS.has(name) || seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}

export function extractSentences(story) {
  if (!story) return [];
  const flat = story.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
  // Split on sentence boundaries
  const parts = flat.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [flat];
  return parts.map((s) => s.trim()).filter((s) => s.length > 2);
}

export function detectChristmas(artist, title, story, hashtags) {
  const hay = `${artist} ${title} ${(hashtags || []).join(' ')}`.toLowerCase();
  return /christmas|weihnacht|xmas|heiligabend|dezember|winter\s+wonderland|silent\s+night|stille\s+nacht|last\s+christmas|merry\s+xmas|driving\s+home\s+for\s+christmas|do\s+they\s+know\s+it|happy\s+xmas|wonderful\s+christmastime|stop\s+the\s+cavalry|power\s+of\s+love.*frankie/i.test(
    hay
  ) || /weihnacht|christmas|xmas|heiligabend/i.test((hashtags || []).join(' '));
}

export function classifySubGenreFallback(artist, title, story, hashtags) {
  if (detectChristmas(artist, title, story, hashtags)) {
    return 'Weihnachten';
  }
  const hay = `${artist} ${title} ${(hashtags || []).join(' ')} ${(story || '').slice(0, 600)}`.toLowerCase();

  if (
    /\b(italo\s*disco|italodisco|gazebo|fancy|ken\s+laszlo|scotch|savage|mike\s+mareen|den\s+harrow|sabrina|righeira|radiorama|miko\s+mission|lian\s+ross|fun\s+fun|my\s+mine|kano|martinelli|valerie\s+dore|ryan\s+paris|baltimora|bad\s+boys\s+blue|c\.?\s*c\.?\s*catch|modern\s+talking|silent\s+circle|video\s+kids|ricchi\s+e\s+poveri|den\s+harrow|italo)\b/i.test(
      hay
    )
  ) {
    return 'Italo Disco';
  }
  if (
    /\b(ndw|neue\s+deutsche\s+welle|nena|falco|grönemeyer|groenemeyer|hubert\s+kah|peter\s+schilling|rheingold|spliff|kiz|liaisons\s+dangereuses|rio\s+reiser|geier\s+sturzflug|klaus\s+lage|spider\s+murphy|münchener\s+freiheit|fehlfarben|bap|trio|purple\s+schulz|die\s+ärzte|die\s+toten\s+hosen|udo\s+lindenberg|markus|frl\.?\s*menke|ukw|peter\s+maffay|kraftwerk|extrabreit|ideal|joachim\s+witt|döf|grauzone|stephan\s+remmler|deutschrock|deutschpop)\b/i.test(
      hay
    )
  ) {
    return 'NDW & Deutsch';
  }
  if (
    /\b(dark\s*wave|darkwave|goth|gothic|post-punk|postpunk|the\s+cure|sisters\s+of\s+mercy|anne\s+clark|joy\s+division|bauhaus|siouxsie|depeche\s+mode.*black|clan\s+of\s+xymox|front\s+242|propaganda|visage|boytronic|camouflage|new\s+order|killing\s+joke|the\s+smiths|echo\s+and\s+the\s+bunnymen)\b/i.test(
      hay
    )
  ) {
    // Keep mainstream synthpop bands like Depeche Mode / New Order / Camouflage in Synthpop unless specifically dark wave
    if (/\b(dark\s*wave|darkwave|goth|post-punk|sisters\s+of\s+mercy|anne\s+clark|joy\s+division|bauhaus|siouxsie|the\s+cure|propaganda|liaisons|front\s+242|killing\s+joke)\b/i.test(hay)) {
      return 'Dark Wave';
    }
  }
  if (
    /\b(hip-hop|hiphop|rap|breakdance|electro\s*funk|grandmaster\s+flash|melle\s+mel|afrika\s+bambaataa|run-dmc|run\s+dmc|beastie\s+boys|biz\s+markie|break\s+machine|herbie\s+hancock|kurtis\s+blow|sugarhill|ll\s+cool\s+j|public\s+enemy|salt-n-pepa|bomb\s+the\s+bass|snap!|eric\s+b|rakim|tone\s+loc|young\s+mc|mantronix)\b/i.test(
      hay
    )
  ) {
    return 'Old School Hip-Hop';
  }
  if (
    /\b(soul|funk|boogie|r&b|rnb|motown|chaka\s+khan|marvin\s+gaye|stevie\s+wonder|luther\s+vandross|alexander\s+o|sos\s+band|imagination|gwen\s+guthrie|joyce\s+sims|dennis\s+edwards|gregory\s+abbott|oliver\s+cheatham|the\s+whispers|gap\s+band|midnight\s+star|timex\s+social\s+club|jody\s+watley|princess|pasadenas|terence\s+trent|earth\s+wind|kool\s+and\s+the\s+gang|lionel\s+richie|whitney\s+houston|sade|simply\s+red|shalamar|freeez|nu\s+shooz|club\s+nouveau|level\s+42|prince|cameo|rick\s+james|billy\s+ocean|anita\s+baker|diana\s+ross|michael\s+jackson|janet\s+jackson|pointer\s+sisters|kool\s+&\s+the\s+gang)\b/i.test(
      hay
    )
  ) {
    return 'Soul, Funk & Boogie';
  }
  if (
    /\b(rock|powerballad|power\s+ballad|hard\s+rock|metal|guitar|gitarre|queen|dire\s+straits|foreigner|whitesnake|scorpions|bon\s+jovi|europe|toto|van\s+halen|guns\s+n|u2|bruce\s+springsteen|bryan\s+adams|pink\s+floyd|supertramp|genesis|phil\s+collins|mike\s+and\s+the\s+mechanics|the\s+police|sting|billy\s+idol|inxs|chicago|barclay\s+james|alan\s+parsons|chris\s+rea|john\s+farnham|starship|heart|journey|reo\s+speedwagon|def\s+leppard|zz\s+top|ac\/dc|aerosmith|meat\s+loaf|bonnie\s+tyler|tina\s+turner|roxette|simple\s+minds|waterboys|fury\s+in\s+the\s+slaughterhouse|peter\s+gabriel|david\s+bowie|roxy\s+music|bryan\s+ferry|chris\s+isaak|joe\s+cocker|elton\s+john|billy\s+joel)\b/i.test(
      hay
    )
  ) {
    return 'Rock & Powerballade';
  }
  if (
    /\b(synthpop|synth-pop|new\s+wave|newwave|synthesizer|depeche\s+mode|human\s+league|ultravox|omd|yazoo|bronski\s+beat|pet\s+shop\s+boys|a-ha|tears\s+for\s+fears|duran\s+duran|spandau\s+ballet|soft\s+cell|erasure|alphaville|eurythmics|talk\s+talk|thompson\s+twins|heaven\s+17|abc|nik\s+kershaw|howard\s+jones|kajagoogoo|men\s+without\s+hats|fiction\s+factory|china\s+crisis|cock\s+robin|visage|animotion|berlin|blancmange|secret\s+service|real\s+life|go\s+west|two\s+of\s+us|paul\s+haig|paul\s+hardcastle|frankie\s+goes|communards|new\s+order|camouflage|alison\s+moyet|kim\s+wilde|sandra|kate\s+bush|giorgio\s+moroder|philip\s+oakey|gary\s+numan|yaz)\b/i.test(
      hay
    )
  ) {
    return 'Synthpop & New Wave';
  }
  return 'Pop & Soundtrack';
}

export function parseTikTokPost(raw, fallbackSongLine = null) {
  const videoId = extractVideoId(raw);
  const text = (raw.text || '').replace(/[\u2060\u200B\uFEFF]/g, '');

  // 1. Parse emoji footer — always prefer the LAST occurrence (bottom footer),
  // because some posts also have intro metadata lines like "📀 Neuaufnahme: ..." or "🎵 80er Ikonen – ..."
  const allArtists = [...text.matchAll(/🎵\s*([^\n📀📅]+)/g)].map((m) => m[1].trim());
  const allTitles = [...text.matchAll(/📀\s*([^\n🎵📅]+)/g)].map((m) => m[1].trim());
  const allYears = [...text.matchAll(/📅\s*([^\n🎵📀#]+)/g)].map((m) => m[1].trim());

  let artist = allArtists.length ? allArtists[allArtists.length - 1] : '';
  let title = allTitles.length ? allTitles[allTitles.length - 1] : '';
  let rawYear = allYears.length ? allYears[allYears.length - 1] : '';

  // Reject non-song-title metadata lines or full sentences
  if (
    /^(?:Album|Original-?Album|LP|Soundtrack|Maxi|Originalsingle|Neuaufnahme|Später auf|Veröffentlichung|Single)\s*:/i.test(
      title
    )
  ) {
    title = '';
  }
  if (artist.length > 55 || /^80er\s*Ikonen\b/i.test(artist) || artist.includes(':')) {
    artist = '';
  }

  // 2. Fallback: look for "Artist – „Title“" or "Artist - „Title“" in body
  if (!artist || !title) {
    const inlineMatch = text.match(/^([^\n–—-]{2,50}?)\s*[–—-]\s*[„"‚']([^„"“”‚'\n]{2,80})[“"”'’]/m);
    if (inlineMatch) {
      if (!artist) artist = inlineMatch[1].trim();
      if (!title) title = inlineMatch[2].trim();
    }
  }

  // 3. Fallback: songs.txt line (from initial scrape 1:1 mapping)
  if ((!artist || !title) && fallbackSongLine) {
    const parts = fallbackSongLine.split(/\s+[-–—]\s+/);
    if (parts.length >= 2) {
      if (!artist) artist = parts[0].trim();
      if (!title) title = parts.slice(1).join(' - ').trim();
    }
  }

  // 4. Fallback: musicMeta ONLY if musicOriginal === false
  if ((!artist || !title) && raw.musicMeta && raw.musicMeta.musicOriginal === false) {
    const ma = (raw.musicMeta.musicAuthor || '').trim();
    const mn = (raw.musicMeta.musicName || '').trim();
    const junk = /^(som original|original sound|suara asli|sonido original|son original|originalton)$/i;
    if (!artist && ma && !junk.test(ma)) artist = ma;
    if (!title && mn && !junk.test(mn)) title = mn;
  }

  // Clean quotes and stray emoji markers around artist/title
  title = title
    .replace(/[🎵📀📅]/g, '')
    .replace(/^[„"“”'’:\-–—\s]+|[„"“”'’\s]+$/g, '')
    .replace(/^(?:Song|Titel|Track)\s*:\s*/i, '')
    .trim();
  artist = normalizeArtistDisplay(
    artist
      .replace(/[🎵📀📅]/g, '')
      .replace(/^(?:Interpret|Künstler|Artist)\s*:\s*/i, '')
  );

  const story = sanitizeStoryText(text);
  const releaseYear = extractPrimaryYear(rawYear, story);
  const hashtags = cleanHashtags(raw.hashtags);
  const sentences = extractSentences(story);
  const openingSentence = sentences[0] || '';

  const views = Number(raw.playCount || 0);
  const likes = Number(raw.diggCount || 0);
  const shares = Number(raw.shareCount || 0);
  const saves = Number(raw.collectCount || 0);
  const comments = Number(raw.commentCount || 0);

  const shareRate = views > 0 ? +(shares / views).toFixed(5) : 0;
  const saveRate = views > 0 ? +(saves / views).toFixed(5) : 0;
  const commentRate = views > 0 ? +(comments / views).toFixed(5) : 0;
  const engagementRate = views > 0 ? +((likes + shares + saves + comments) / views).toFixed(5) : 0;

  const isChristmas = detectChristmas(artist, title, story, hashtags);
  const subGenre = classifySubGenreFallback(artist, title, story, hashtags);

  return {
    videoId,
    artist: artist || 'Unbekannter Interpret',
    title: title || 'Unbekannter Titel',
    canonicalKey: canonicalSongKey(artist, title),
    releaseYear,
    rawYear: rawYear || null,
    subGenre,
    mood: null,
    isChristmas,
    story,
    openingSentence,
    hashtags,
    publishedAt: raw.createTimeISO || new Date().toISOString(),
    tiktokUrl: raw.webVideoUrl || `https://www.tiktok.com/@heinrich80er/video/${videoId}`,
    metrics: {
      views,
      likes,
      shares,
      saves,
      comments,
      shareRate,
      saveRate,
      commentRate,
      engagementRate,
    },
    coverPath: null,
    dominantColor: '#1D1D1F',
    previewUrl: null,
    itunesTrackUrl: null,
    rematchGroupId: null,
    needsEnrichment: !artist || !title || !releaseYear,
  };
}

export function assignRematchGroups(posts) {
  const byKey = new Map();
  for (const post of posts) {
    if (!post.canonicalKey || post.canonicalKey === '::') continue;
    if (!byKey.has(post.canonicalKey)) byKey.set(post.canonicalKey, []);
    byKey.get(post.canonicalKey).push(post);
  }
  for (const [key, list] of byKey.entries()) {
    if (list.length > 1) {
      // Sort chronologically
      list.sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime());
      const groupId = `rematch_${key.replace(/[^a-z0-9]+/g, '_')}`;
      for (const p of list) {
        p.rematchGroupId = groupId;
      }
    } else {
      list[0].rematchGroupId = null;
    }
  }
  return posts;
}

export function parseRecommendationsFile(rawText) {
  const lines = rawText.split(/\r?\n/);
  const seen = new Set();
  const items = [];
  let idx = 0;

  for (const rawLine of lines) {
    let line = rawLine
      .replace(/[\u2060\u200B\uFEFF]/g, '')
      .replace(/^\s*(?:\d+[\.\)\-:\s]+|[-•*▪︎]\s*)/, '')
      .trim();
    if (!line || line.length < 4) continue;

    // Split by spaced dash or en/em dash
    let parts = line.split(/\s+[–—-]\s+/);
    if (parts.length < 2) {
      parts = line.split(/[–—]/);
    }
    if (parts.length < 2) continue;

    const artist = normalizeArtistDisplay(parts[0]);
    const title = parts
      .slice(1)
      .join(' - ')
      .replace(/^[„"“”'’]+|[„"“”'’]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!artist || !title) continue;
    const key = canonicalSongKey(artist, title);
    if (seen.has(key)) continue;
    seen.add(key);
    idx += 1;

    items.push({
      id: `rec_${String(idx).padStart(3, '0')}`,
      artist,
      title,
      canonicalKey: key,
      releaseYear: null,
      subGenre: classifySubGenreFallback(artist, title, '', []),
      coverPath: null,
      dominantColor: '#1D1D1F',
      previewUrl: null,
      itunesTrackUrl: null,
      matchedVideoId: null,
    });
  }
  return items;
}
