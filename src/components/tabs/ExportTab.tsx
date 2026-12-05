import React, { useState } from 'react';
import type { ArchiveData, ArchivePost } from '../../types/data';
import { SegmentedControl } from '../SegmentedControl';
import { AlbumCover } from '../AlbumCover';
import { IconExport } from '../Icons';
import { exportSongShareCard, exportYearSummaryShareCard } from '../../utils/exportShareCard';
import { exportArchivPoster, type PosterSort } from '../../utils/exportPoster';
import { exportStorybookPdf } from '../../utils/exportStorybook';
import { exportChronikCsv, exportPlaylistTxt } from '../../utils/exportData';
import { formatNumber } from '../../utils/format';

interface ExportTabProps {
  archive: ArchiveData;
}

export const ExportTab: React.FC<ExportTabProps> = ({ archive }) => {
  const [posterSort, setPosterSort] = useState<PosterSort>('views');
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [storybookProgress, setStorybookProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const featuredSongs: ArchivePost[] = [...archive.posts]
    .sort((a, b) => b.metrics.shares - a.metrics.shares)
    .slice(0, 6);

  const runTask = async (taskId: string, fn: () => Promise<unknown>, doneText: string) => {
    if (busyTask) return;
    setBusyTask(taskId);
    setStatusMessage(null);
    try {
      await fn();
      setStatusMessage(doneText);
    } catch {
      setStatusMessage('Hat leider nicht geklappt. Versuche es einfach noch einmal.');
    } finally {
      setBusyTask(null);
      setStorybookProgress(0);
    }
  };

  return (
    <div className="space-y-4">
      <header className="pt-1">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
          Direkt auf deinem iPhone
        </p>
        <h1 className="text-[31px] font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-tight mt-0.5">
          Export
        </h1>
      </header>

      {statusMessage && (
        <div
          role="status"
          className="ios-card px-4 py-3 text-[14px] font-medium text-[var(--text-primary)] border-[var(--accent-gold-border)]"
        >
          {statusMessage}
        </div>
      )}

      {/* 1. 9:16 Apple-Replay Share Cards */}
      <section className="ios-card p-4 space-y-3.5">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
            Bilder zum Teilen
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Hochformat-Bilder fürs Handy, bereit für TikTok, Instagram oder WhatsApp
          </p>
        </div>

        <button
          type="button"
          disabled={Boolean(busyTask)}
          onClick={() =>
            runTask(
              'summary-card',
              () => exportYearSummaryShareCard(archive),
              'Jahresrückblick als Bild gespeichert.'
            )
          }
          className="w-full min-h-[50px] rounded-[14px] bg-[var(--accent-signal)] text-white font-semibold text-[16px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50"
        >
          <IconExport size={18} />
          <span>
            {busyTask === 'summary-card' ? 'Wird erstellt …' : 'Jahresrückblick speichern'}
          </span>
        </button>

        <div className="pt-1 space-y-2">
          <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
            Einzelner Song (auch direkt in den Song-Details):
          </p>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {featuredSongs.map((post) => (
              <button
                key={post.videoId}
                type="button"
                disabled={Boolean(busyTask)}
                onClick={() =>
                  runTask(
                    `song-${post.videoId}`,
                    () => exportSongShareCard(post),
                    `Bild für „${post.title}“ gespeichert.`
                  )
                }
                className="shrink-0 w-[94px] text-left active:scale-95 transition-transform disabled:opacity-50"
              >
                <AlbumCover
                  src={post.coverPath}
                  alt={post.title}
                  artist={post.artist}
                  dominantColor={post.dominantColor}
                  size="full"
                  className="!rounded-[12px]"
                />
                <p className="text-[12px] font-semibold text-[var(--text-primary)] truncate mt-1.5">
                  {post.title}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">{post.artist}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Edition 2026 Archiv-Poster */}
      <section className="ios-card p-4 space-y-3.5">
        <div>
          <span
            className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border mb-1"
            style={{
              color: 'var(--accent-gold)',
              backgroundColor: 'var(--accent-gold-soft)',
              borderColor: 'var(--accent-gold-border)',
            }}
          >
            Zum Drucken
          </span>
          <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
            „Edition 2026“ Poster
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Deine 100 Albumcover als klares 10×10-Poster für die Wand
          </p>
        </div>

        <SegmentedControl
          compact
          ariaLabel="Sortierung fürs Poster wählen"
          value={posterSort}
          onChange={setPosterSort}
          options={[
            { value: 'views', label: 'Aufrufe' },
            { value: 'shares', label: 'Geteilt' },
            { value: 'chronological', label: 'Zeitlich' },
          ]}
        />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={Boolean(busyTask)}
            onClick={() =>
              runTask(
                'poster-png',
                () => exportArchivPoster(archive, posterSort, 'png'),
                'Poster (PNG) gespeichert.'
              )
            }
            className="min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
          >
            {busyTask === 'poster-png' ? 'Wird erstellt …' : 'Als Bild (PNG)'}
          </button>
          <button
            type="button"
            disabled={Boolean(busyTask)}
            onClick={() =>
              runTask(
                'poster-pdf',
                () => exportArchivPoster(archive, posterSort, 'pdf'),
                'Poster (PDF) gespeichert.'
              )
            }
            className="min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
          >
            {busyTask === 'poster-pdf' ? 'Wird erstellt …' : 'Als PDF'}
          </button>
        </div>
      </section>

      {/* 3. Dein 80er-Buch (PDF) */}
      <section className="ios-card p-4 space-y-3">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
            Dein 80er-Buch (PDF)
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Alle {formatNumber(archive.summary.totalPosts)} Geschichten zum Nachlesen, mit
            Inhaltsverzeichnis und QR-Codes zu jedem Video
          </p>
        </div>

        {busyTask === 'storybook' && (
          <div className="space-y-1">
            <div className="h-2 rounded-full bg-[var(--bg-card-subtle)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-signal)] transition-all duration-150"
                style={{ width: `${storybookProgress}%` }}
              />
            </div>
            <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
              Buchseiten werden erstellt … {storybookProgress} %
            </p>
          </div>
        )}

        <button
          type="button"
          disabled={Boolean(busyTask)}
          onClick={() =>
            runTask(
              'storybook',
              () => exportStorybookPdf(archive, setStorybookProgress),
              '80er-Buch (PDF) gespeichert.'
            )
          }
          className="w-full min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
        >
          {busyTask === 'storybook' ? 'Wird erstellt …' : 'Als PDF speichern'}
        </button>
      </section>

      {/* 4. Tabelle & Songliste (CSV + TXT) */}
      <section className="ios-card p-4 space-y-3">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
            Tabelle & Songliste
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Alle Zahlen als Tabelle für Excel (CSV) oder als einfache Songliste zum Kopieren für
            Apple Music und Spotify (TXT)
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={Boolean(busyTask)}
            onClick={() =>
              runTask('csv', () => exportChronikCsv(archive), 'Tabelle für Excel (CSV) gespeichert.')
            }
            className="min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
          >
            Tabelle (CSV)
          </button>
          <button
            type="button"
            disabled={Boolean(busyTask)}
            onClick={() =>
              runTask('txt', () => exportPlaylistTxt(archive), 'Songliste (TXT) gespeichert.')
            }
            className="min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
          >
            Songliste (TXT)
          </button>
        </div>
      </section>
    </div>
  );
};
