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
      setStatusMessage('Export konnte nicht abgeschlossen werden. Bitte erneut versuchen.');
    } finally {
      setBusyTask(null);
      setStorybookProgress(0);
    }
  };

  return (
    <div className="space-y-4">
      <header className="pt-1">
        <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
          Download-Center · 100 % lokal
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
            9:16 Replay-Share-Cards
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Hochauflösende Story-Karten (1080×1920 px) für TikTok, Instagram oder WhatsApp
          </p>
        </div>

        <button
          type="button"
          disabled={Boolean(busyTask)}
          onClick={() =>
            runTask(
              'summary-card',
              () => exportYearSummaryShareCard(archive),
              'Jahres-Bilanz-Card erstellt.'
            )
          }
          className="w-full min-h-[50px] rounded-[14px] bg-[var(--accent-signal)] text-white font-semibold text-[16px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-50"
        >
          <IconExport size={18} />
          <span>
            {busyTask === 'summary-card' ? 'Erstelle PNG …' : 'Jahres-Bilanz als 9:16 PNG'}
          </span>
        </button>

        <div className="pt-1 space-y-2">
          <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
            Einzel-Song-Card (oder direkt in jedem Liner-Notes-Sheet):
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
                    `Share-Card für „${post.title}“ erstellt.`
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
            Druckfähig
          </span>
          <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
            „Edition 2026“ Archiv-Poster
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Minimalistisches 10×10-Raster deiner Top-100-Albumcover mit sauberer Typografie
          </p>
        </div>

        <SegmentedControl
          compact
          ariaLabel="Poster-Sortierung wählen"
          value={posterSort}
          onChange={setPosterSort}
          options={[
            { value: 'views', label: 'Nach Views' },
            { value: 'shares', label: 'Nach Shares' },
            { value: 'chronological', label: 'Chronologisch' },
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
                'Edition 2026 Poster (PNG) erstellt.'
              )
            }
            className="min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
          >
            {busyTask === 'poster-png' ? 'Rendere …' : 'Als PNG laden'}
          </button>
          <button
            type="button"
            disabled={Boolean(busyTask)}
            onClick={() =>
              runTask(
                'poster-pdf',
                () => exportArchivPoster(archive, posterSort, 'pdf'),
                'Edition 2026 Poster (PDF) erstellt.'
              )
            }
            className="min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
          >
            {busyTask === 'poster-pdf' ? 'Rendere …' : 'Als PDF laden'}
          </button>
        </div>
      </section>

      {/* 3. 80er-Storybook (PDF) */}
      <section className="ios-card p-4 space-y-3">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
            80er-Storybook (PDF)
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Alle {formatNumber(archive.summary.totalPosts)} bereinigten Song-Geschichten mit
            Inhaltsverzeichnis und scannbaren TikTok-QR-Codes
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
              Setze Buchseiten & QR-Codes … {storybookProgress} %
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
              '80er-Storybook (PDF) erstellt.'
            )
          }
          className="w-full min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
        >
          {busyTask === 'storybook' ? 'Erstelle PDF …' : '80er-Storybook als PDF exportieren'}
        </button>
      </section>

      {/* 4. Song-Chronik & Playlist (CSV + TXT) */}
      <section className="ios-card p-4 space-y-3">
        <div>
          <h2 className="text-[18px] font-bold text-[var(--text-primary)]">
            Song-Chronik & Playlist
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Vollständige Metriken-Tabelle (CSV) oder reine „Interpret - Titel“-Liste (TXT) für
            Apple Music / Spotify Import
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={Boolean(busyTask)}
            onClick={() =>
              runTask('csv', () => exportChronikCsv(archive), 'Song-Chronik (CSV) erstellt.')
            }
            className="min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
          >
            Chronik (CSV)
          </button>
          <button
            type="button"
            disabled={Boolean(busyTask)}
            onClick={() =>
              runTask('txt', () => exportPlaylistTxt(archive), 'Playlist-Liste (TXT) erstellt.')
            }
            className="min-h-[48px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] disabled:opacity-50"
          >
            Playlist (TXT)
          </button>
        </div>
      </section>
    </div>
  );
};
