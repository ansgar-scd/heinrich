import type { ArchiveData } from '../types/data';
import { formatBerlinDate, formatBerlinTime } from './format';
import { shareOrDownloadBlob } from './exportShareCard';

function csvEscape(val: string | number | null | undefined): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r;]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function exportChronikCsv(archive: ArchiveData) {
  const headers = [
    'Datum (MEZ/MESZ)',
    'Uhrzeit',
    'Interpret',
    'Titel',
    'Erscheinungsjahr',
    'Sub-Genre',
    'Aufrufe',
    'Likes',
    'Shares',
    'Saves',
    'Kommentare',
    'Share-Rate (%)',
    'Save-Rate (%)',
    'Kommentar-Rate (%)',
    'TikTok-Link',
  ];

  const rows = [...archive.posts]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .map((p) =>
      [
        formatBerlinDate(p.publishedAt),
        formatBerlinTime(p.publishedAt),
        p.artist,
        p.title,
        p.releaseYear || '',
        p.subGenre,
        p.metrics.views,
        p.metrics.likes,
        p.metrics.shares,
        p.metrics.saves,
        p.metrics.comments,
        (p.metrics.shareRate * 100).toFixed(2).replace('.', ','),
        (p.metrics.saveRate * 100).toFixed(2).replace('.', ','),
        (p.metrics.commentRate * 100).toFixed(2).replace('.', ','),
        p.tiktokUrl,
      ]
        .map(csvEscape)
        .join(';')
    );

  // UTF-8 BOM for seamless Excel & Apple Numbers import
  const csv = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  return shareOrDownloadBlob(blob, 'heinrich80er-song-chronik-2026.csv', 'Heinrich 80er — Song-Chronik (CSV)');
}

export async function exportPlaylistTxt(archive: ArchiveData) {
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const p of archive.posts) {
    if (seen.has(p.canonicalKey)) continue;
    seen.add(p.canonicalKey);
    lines.push(`${p.artist} - ${p.title}`);
  }
  const blob = new Blob([lines.join('\r\n')], { type: 'text/plain;charset=utf-8' });
  return shareOrDownloadBlob(blob, 'heinrich80er-playlist-2026.txt', 'Heinrich 80er — Playlist (TXT)');
}
