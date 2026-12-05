import { jsPDF } from 'jspdf';
import type { ArchiveData, ArchivePost } from '../types/data';
import { formatCompact, formatNumber } from './format';
import { shareOrDownloadBlob } from './exportShareCard';

export type PosterSort = 'views' | 'shares' | 'chronological';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function pickTop100(posts: ArchivePost[], sort: PosterSort): ArchivePost[] {
  const seen = new Set<string>();
  const unique: ArchivePost[] = [];
  for (const p of posts) {
    if (!seen.has(p.canonicalKey)) {
      seen.add(p.canonicalKey);
      unique.push(p);
    }
  }
  if (sort === 'views') {
    unique.sort((a, b) => b.metrics.views - a.metrics.views);
  } else if (sort === 'shares') {
    unique.sort((a, b) => b.metrics.shares - a.metrics.shares);
  } else {
    unique.sort((a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime());
  }
  return unique.slice(0, 100);
}

async function renderPosterCanvas(archive: ArchiveData, sort: PosterSort): Promise<HTMLCanvasElement> {
  const W = 2400;
  const H = 3200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Clean archival off-white paper canvas
  ctx.fillStyle = '#F5F5F7';
  ctx.fillRect(0, 0, W, H);

  // 10x10 collage grid
  const margin = 140;
  const gap = 14;
  const gridW = W - margin * 2;
  const cell = Math.floor((gridW - gap * 9) / 10);
  const actualGridW = cell * 10 + gap * 9;
  const startX = Math.floor((W - actualGridW) / 2);
  const startY = 160;

  const selected = pickTop100(archive.posts, sort);
  const loaded = await Promise.all(
    selected.map((p) => (p.coverPath ? loadImage(p.coverPath) : Promise.resolve(null)))
  );

  for (let i = 0; i < 100; i++) {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const x = startX + col * (cell + gap);
    const y = startY + row * (cell + gap);
    const img = loaded[i];
    const post = selected[i];

    if (img) {
      ctx.drawImage(img, x, y, cell, cell);
    } else {
      ctx.fillStyle = post?.dominantColor || '#1D1D1F';
      ctx.fillRect(x, y, cell, cell);
    }
    ctx.strokeStyle = 'rgba(29,29,31,0.10)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, cell, cell);
  }

  // Divider line
  const footerY = startY + actualGridW + 130;
  ctx.strokeStyle = 'rgba(29,29,31,0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(startX, footerY - 50);
  ctx.lineTo(startX + actualGridW, footerY - 50);
  ctx.stroke();

  // Typography footer
  ctx.fillStyle = '#8C6D1F';
  ctx.font = '600 34px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EDITION 2026  ·  PERSÖNLICHES ARCHIV', startX, footerY + 20);

  ctx.fillStyle = '#1D1D1F';
  ctx.font = '700 108px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.fillText('Heinrich 80er', startX, footerY + 145);

  const sortLabel =
    sort === 'views'
      ? 'Top 100 nach Aufrufen'
      : sort === 'shares'
      ? 'Top 100 am häufigsten geteilt'
      : 'Erste 100 Geschichten in Reihenfolge';

  ctx.fillStyle = '#515154';
  ctx.font = 'italic 48px Georgia, serif';
  ctx.fillText(`Replay ’26 · ${sortLabel}`, startX, footerY + 225);

  // Right-aligned archival metadata
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1D1D1F';
  ctx.font = '600 42px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif';
  ctx.fillText(`${formatNumber(archive.summary.totalPosts)} Geschichten`, startX + actualGridW, footerY + 100);
  ctx.fillStyle = '#515154';
  ctx.font = '500 36px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.fillText(
    `${formatCompact(archive.summary.totalViews)} Aufrufe  ·  @heinrich80er`,
    startX + actualGridW,
    footerY + 165
  );
  ctx.fillStyle = '#8C6D1F';
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
  ctx.fillText('Weihnachten 2026', startX + actualGridW, footerY + 225);

  return canvas;
}

export async function exportArchivPoster(
  archive: ArchiveData,
  sort: PosterSort,
  format: 'png' | 'pdf'
) {
  const canvas = await renderPosterCanvas(archive, sort);
  if (format === 'png') {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png', 0.94)
    );
    if (!blob) return;
    return shareOrDownloadBlob(
      blob,
      `heinrich80er-edition-2026-poster-${sort}.png`,
      'Heinrich 80er — Edition 2026 Poster'
    );
  }

  // Print-ready PDF (A3 proportional: 297 x 396 mm -> A4 fit 210 x 280 mm)
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  doc.addImage(dataUrl, 'JPEG', 0, 8.5, 210, 280);
  const pdfBlob = doc.output('blob');
  return shareOrDownloadBlob(
    pdfBlob,
    `heinrich80er-edition-2026-poster-${sort}.pdf`,
    'Heinrich 80er — Edition 2026 Poster (PDF)'
  );
}
