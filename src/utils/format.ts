import type { SubGenre } from '../types/data';

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('de-DE').format(Math.round(n));
}

export function formatCompact(n: number): string {
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1).replace('.', ',')} Mio.`;
  }
  if (n >= 10_000) {
    return `${(n / 1_000).toFixed(1).replace('.', ',')} Tsd.`;
  }
  return formatNumber(n);
}

export function formatPercent(rate: number, decimals = 1): string {
  return `${(rate * 100).toFixed(decimals).replace('.', ',')} %`;
}

export function formatBerlinDate(iso: string): string {
  return new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(iso));
}

export function formatBerlinDateShort(iso: string): string {
  return new Intl.DateTimeFormat('de-DE', {
    timeZone: 'Europe/Berlin',
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(iso));
}

export function formatBerlinTime(iso: string): string {
  return (
    new Intl.DateTimeFormat('de-DE', {
      timeZone: 'Europe/Berlin',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso)) + ' Uhr'
  );
}

export function formatBerlinDateTime(iso: string): string {
  return `${formatBerlinDate(iso)} · ${formatBerlinTime(iso)}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const names = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const idx = parseInt(m, 10) - 1;
  return `${names[idx] || m} ’${(y || '').slice(-2)}`;
}

export const GENRE_COLORS: Record<SubGenre, string> = {
  'Synthpop & New Wave': '#FA2D48',
  'Rock & Powerballade': '#0A84FF',
  'Soul, Funk & Boogie': '#FF9F0A',
  'Italo Disco': '#BF5AF2',
  'NDW & Deutsch': '#30D158',
  'Dark Wave': '#5E5CE6',
  'Old School Hip-Hop': '#FF6482',
  'Pop & Soundtrack': '#64D2FF',
  Weihnachten: '#D4AF6A',
};

export function getGenreColor(genre: SubGenre): string {
  return GENRE_COLORS[genre] || '#8E8E93';
}

export function extractQuoteTwoSentences(story: string, artist?: string, title?: string, mask = false): string {
  const flat = (story || '').replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
  const sentences = flat.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [flat];
  let out = sentences.slice(0, 2).join(' ').trim();
  if (mask && artist && title) {
    const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const tokens = [
      title,
      artist,
      ...artist.split(/\s*(?:&|feat\.?|and|und)\s*/i),
    ]
      .map((t) => t.trim())
      .filter((t) => t.length >= 3);
    for (const tok of tokens) {
      out = out.replace(new RegExp(escapeRe(tok), 'gi'), '•••••');
    }
  }
  return out;
}
