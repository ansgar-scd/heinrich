import type { ArchiveData, ArchivePost } from '../types/data';
import { extractQuoteTwoSentences, formatCompact, formatNumber, formatPercent } from './format';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 4) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[.,;:\s]+$/, '') + ' …';
  }
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function shareOrDownloadBlob(blob: Blob, filename: string, title: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ title, files: [file] });
      return 'shared';
    } catch {
      // User cancelled or share failed; fall through to download only if not AbortError
      return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

export async function exportSongShareCard(post: ArchivePost) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Ambient dark background derived from cover dominant color
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, post.dominantColor || '#262028');
  grad.addColorStop(0.55, '#121216');
  grad.addColorStop(1, '#0B0B0D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle top darkening for legibility
  ctx.fillStyle = 'rgba(11, 11, 13, 0.36)';
  ctx.fillRect(0, 0, W, H);

  // Top header
  ctx.fillStyle = '#D4AF6A';
  ctx.font = '600 30px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HEINRICH 80ER  ·  REPLAY ’26', W / 2, 130);

  // Album cover
  const coverSize = 680;
  const coverX = (W - coverSize) / 2;
  const coverY = 200;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  roundRect(ctx, coverX, coverY, coverSize, coverSize, 36);
  ctx.fillStyle = '#1C1C22';
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, coverX, coverY, coverSize, coverSize, 36);
  ctx.clip();
  const img = post.coverPath ? await loadImage(post.coverPath) : null;
  if (img) {
    ctx.drawImage(img, coverX, coverY, coverSize, coverSize);
  } else {
    ctx.fillStyle = post.dominantColor || '#2C2C32';
    ctx.fillRect(coverX, coverY, coverSize, coverSize);
  }
  ctx.restore();

  // Hairline cover border
  roundRect(ctx, coverX, coverY, coverSize, coverSize, 36);
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Title & Artist
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F5F5F7';
  ctx.font = '700 58px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  const titleLines = wrapLines(ctx, post.title, 900, 2);
  let y = 980;
  for (const line of titleLines) {
    ctx.fillText(line, W / 2, y);
    y += 70;
  }

  ctx.fillStyle = '#A1A1A6';
  ctx.font = '500 38px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.fillText(
    `${post.artist}${post.releaseYear ? `  ·  ${post.releaseYear}` : ''}`,
    W / 2,
    y + 12
  );

  // Editorial Serif 2-line quote
  const quote = `„${extractQuoteTwoSentences(post.story)}“`;
  ctx.fillStyle = '#F5F5F7';
  ctx.font = 'italic 42px Georgia, "Times New Roman", serif';
  const quoteLines = wrapLines(ctx, quote, 880, 4);
  y += 120;
  for (const line of quoteLines) {
    ctx.fillText(line, W / 2, y);
    y += 58;
  }

  // Metrics pill bar
  const pillY = 1580;
  const pillW = 860;
  const pillH = 136;
  const pillX = (W - pillW) / 2;
  roundRect(ctx, pillX, pillY, pillW, pillH, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const stats = [
    { label: 'Aufrufe', value: formatCompact(post.metrics.views) },
    { label: 'Geteilt', value: formatNumber(post.metrics.shares) },
    { label: 'Gespeichert', value: formatNumber(post.metrics.saves) },
  ];
  stats.forEach((st, idx) => {
    const cx = pillX + (pillW / 3) * (idx + 0.5);
    ctx.fillStyle = '#F5F5F7';
    ctx.font = '700 40px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    ctx.fillText(st.value, cx, pillY + 62);
    ctx.fillStyle = '#A1A1A6';
    ctx.font = '500 26px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    ctx.fillText(st.label, cx, pillY + 104);
  });

  // Footer
  ctx.fillStyle = '#8E8E93';
  ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.fillText(`@heinrich80er  ·  ${post.subGenre}`, W / 2, 1825);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 0.95)
  );
  if (!blob) return;
  const slug = `${post.artist}-${post.title}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
  return shareOrDownloadBlob(blob, `heinrich80er-${slug}.png`, `${post.artist} – ${post.title}`);
}

export async function exportYearSummaryShareCard(archive: ArchiveData) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#1B1612');
  grad.addColorStop(0.5, '#0F0F13');
  grad.addColorStop(1, '#0B0B0D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Gold seal pill
  ctx.textAlign = 'center';
  roundRect(ctx, W / 2 - 260, 120, 520, 64, 32);
  ctx.fillStyle = 'rgba(212, 175, 106, 0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 175, 106, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#D4AF6A';
  ctx.font = '600 28px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.fillText('FÜR HEINRICH · WEIHNACHTEN 2026', W / 2, 162);

  // Title
  ctx.fillStyle = '#F5F5F7';
  ctx.font = '700 76px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.fillText('Heinrich 80er', W / 2, 310);
  ctx.fillStyle = '#FA2D48';
  ctx.font = 'italic 54px Georgia, serif';
  ctx.fillText('Replay ’26 · Jahresrückblick', W / 2, 386);

  // 3x3 mosaic of top 9 album covers
  const top9 = [...archive.posts]
    .sort((a, b) => b.metrics.views - a.metrics.views)
    .filter((p) => p.coverPath)
    .slice(0, 9);
  const gridSize = 720;
  const cell = 228;
  const gap = 18;
  const startX = (W - gridSize) / 2;
  const startY = 460;

  for (let i = 0; i < top9.length; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = startX + col * (cell + gap);
    const y = startY + row * (cell + gap);
    const img = top9[i].coverPath ? await loadImage(top9[i].coverPath!) : null;
    ctx.save();
    roundRect(ctx, x, y, cell, cell, 22);
    ctx.clip();
    if (img) ctx.drawImage(img, x, y, cell, cell);
    else {
      ctx.fillStyle = '#222228';
      ctx.fillRect(x, y, cell, cell);
    }
    ctx.restore();
  }

  // Summary metrics 2x2 cards
  const cards = [
    { label: 'Erzählte Songs', value: formatNumber(archive.summary.totalPosts) },
    { label: 'Aufrufe insgesamt', value: formatCompact(archive.summary.totalViews) },
    { label: 'Aktive Tage', value: formatNumber(archive.summary.activeDays) },
    {
      label: 'Stärkstes Jahr',
      value: `${archive.replayHighlights.topYearByCount?.year || 1984} (${archive.replayHighlights.topYearByCount?.count || 0})`,
    },
  ];
  const cardW = 420;
  const cardH = 165;
  const cardGap = 28;
  const gridLeft = (W - (cardW * 2 + cardGap)) / 2;
  const gridTop = 1260;

  cards.forEach((c, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = gridLeft + col * (cardW + cardGap);
    const y = gridTop + row * (cardH + cardGap);
    roundRect(ctx, x, y, cardW, cardH, 26);
    ctx.fillStyle = '#16161A';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,245,247,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#A1A1A6';
    ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
    ctx.fillText(c.label, x + 34, y + 60);

    ctx.fillStyle = '#F5F5F7';
    ctx.font = '700 48px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
    ctx.fillText(c.value, x + 34, y + 126);
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#A1A1A6';
  ctx.font = '500 30px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.fillText(
    `${formatPercent(archive.medians.shareRate, 2)} geteilt  ·  ${formatNumber(archive.summary.totalShares)}× geteilt  ·  ${formatNumber(archive.summary.totalSaves)}× gespeichert`,
    W / 2,
    1730
  );
  ctx.fillStyle = '#D4AF6A';
  ctx.font = '600 30px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.fillText('@heinrich80er', W / 2, 1825);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 0.95)
  );
  if (!blob) return;
  return shareOrDownloadBlob(blob, 'heinrich80er-replay-2026-bilanz.png', 'Heinrich 80er — Replay ’26');
}
