import React, { useState } from 'react';
import type { ArchiveData, ArchivePost } from '../types/data';
import type { AudioPlayerController } from '../hooks/useAudioPlayer';
import { BottomSheet } from './BottomSheet';
import { AlbumCover } from './AlbumCover';
import { IconPlay, IconPause, IconExternal, IconExport, IconChevronRight } from './Icons';
import {
  formatBerlinDateTime,
  formatCompact,
  formatNumber,
  formatPercent,
  getGenreColor,
} from '../utils/format';
import { exportSongShareCard } from '../utils/exportShareCard';

interface LinerNotesSheetProps {
  post: ArchivePost | null;
  archive: ArchiveData;
  postsById: Map<string, ArchivePost>;
  player: AudioPlayerController;
  onClose: () => void;
  onSelectPost: (post: ArchivePost) => void;
}

function compareToMedian(value: number, median: number): string {
  if (!median || median <= 0) return 'Im Schnitt';
  const ratio = value / median;
  if (ratio >= 2.0) return `${ratio.toFixed(1).replace('.', ',')}× über Median`;
  if (ratio >= 1.15) return `+${Math.round((ratio - 1) * 100)} % über Median`;
  if (ratio >= 0.85) return 'Im Account-Median';
  return 'Solide Basis';
}

export const LinerNotesSheet: React.FC<LinerNotesSheetProps> = ({
  post,
  archive,
  postsById,
  player,
  onClose,
  onSelectPost,
}) => {
  const [exporting, setExporting] = useState(false);

  if (!post) return null;

  const isPlayingThis = player.currentTrack?.id === post.videoId && player.isPlaying;

  // Find sibling rematch posts
  const rematchSiblings = post.rematchGroupId
    ? archive.posts.filter(
        (p) => p.rematchGroupId === post.rematchGroupId && p.videoId !== post.videoId
      )
    : [];

  const handlePlay = () => {
    if (!post.previewUrl) return;
    player.playTrack({
      id: post.videoId,
      artist: post.artist,
      title: post.title,
      coverPath: post.coverPath,
      previewUrl: post.previewUrl,
      dominantColor: post.dominantColor,
    });
  };

  const handleExportCard = async () => {
    setExporting(true);
    try {
      await exportSongShareCard(post);
    } finally {
      setExporting(false);
    }
  };

  const paragraphs = (post.story || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <BottomSheet
      open={Boolean(post)}
      onClose={onClose}
      title="Liner Notes"
      subtitle={`${post.releaseYear || '80er'} · ${formatBerlinDateTime(post.publishedAt)}`}
    >
      <div className="space-y-5 pb-4">
        {/* Hero Cover & Track Identity */}
        <div className="flex flex-col items-center text-center pt-1">
          <div className="w-[216px] max-w-[68%] shadow-lg rounded-[18px]">
            <AlbumCover
              src={post.coverPath}
              alt={`${post.artist} – ${post.title}`}
              artist={post.artist}
              dominantColor={post.dominantColor}
              size="full"
            />
          </div>

          <h3 className="font-editorial text-[24px] font-semibold text-[var(--text-primary)] leading-snug mt-4 px-2">
            {post.title}
          </h3>
          <p className="text-[16px] font-medium text-[var(--text-secondary)] mt-0.5">
            {post.artist}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
            {post.releaseYear && (
              <span className="px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[var(--bg-card-subtle)] text-[var(--text-primary)] tabular-nums">
                {post.releaseYear}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[var(--bg-card-subtle)] text-[var(--text-primary)] inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getGenreColor(post.subGenre) }}
              />
              {post.subGenre}
            </span>
            {post.isChristmas && (
              <span
                className="px-2.5 py-1 rounded-full text-[12px] font-semibold border"
                style={{
                  color: 'var(--accent-gold)',
                  backgroundColor: 'var(--accent-gold-soft)',
                  borderColor: 'var(--accent-gold-border)',
                }}
              >
                Dezember-Special
              </span>
            )}
          </div>
        </div>

        {/* Audio Preview CTA */}
        {post.previewUrl ? (
          <button
            type="button"
            onClick={handlePlay}
            className="w-full min-h-[50px] rounded-[14px] bg-[var(--accent-signal)] text-white font-semibold text-[16px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            {isPlayingThis ? <IconPause size={18} /> : <IconPlay size={18} />}
            <span>{isPlayingThis ? 'Hörprobe pausieren' : '30s-Hörprobe abspielen'}</span>
          </button>
        ) : (
          <p className="text-center text-[13px] text-[var(--text-secondary)]">
            Für diesen Titel ist keine 30s-Vorschau verfügbar.
          </p>
        )}

        {/* Editorial Story Card */}
        <article className="ios-card p-5 space-y-3.5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Die Geschichte
          </p>
          <div className="space-y-3 font-editorial text-[17px] leading-[1.6] text-[var(--text-primary)]">
            {paragraphs.length > 0 ? (
              paragraphs.map((para, idx) => (
                <p key={idx} className="m-0">
                  {para}
                </p>
              ))
            ) : (
              <p className="m-0 text-[var(--text-secondary)]">Keine Story hinterlegt.</p>
            )}
          </div>
        </article>

        {/* Performance vs Account Median */}
        <section className="ios-card p-4 space-y-3" aria-label="Resonanz im Vergleich zum Median">
          <div className="flex items-baseline justify-between">
            <h4 className="text-[14px] font-semibold text-[var(--text-primary)]">
              Community-Echo
            </h4>
            <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
              Median: {formatCompact(archive.medians.views)} Views
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[12px] bg-[var(--bg-card-subtle)] p-3">
              <p className="text-[12px] text-[var(--text-secondary)]">Aufrufe</p>
              <p className="text-[19px] font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
                {formatNumber(post.metrics.views)}
              </p>
              <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                {compareToMedian(post.metrics.views, archive.medians.views)}
              </p>
            </div>

            <div className="rounded-[12px] bg-[var(--bg-card-subtle)] p-3">
              <p className="text-[12px] text-[var(--text-secondary)]">Share-Rate</p>
              <p className="text-[19px] font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
                {formatPercent(post.metrics.shareRate, 2)}
              </p>
              <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5 tabular-nums">
                {formatNumber(post.metrics.shares)} Shares ·{' '}
                {compareToMedian(post.metrics.shareRate, archive.medians.shareRate)}
              </p>
            </div>

            <div className="rounded-[12px] bg-[var(--bg-card-subtle)] p-3">
              <p className="text-[12px] text-[var(--text-secondary)]">Save-Rate</p>
              <p className="text-[19px] font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
                {formatPercent(post.metrics.saveRate, 2)}
              </p>
              <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5 tabular-nums">
                {formatNumber(post.metrics.saves)} Saves ·{' '}
                {compareToMedian(post.metrics.saveRate, archive.medians.saveRate)}
              </p>
            </div>

            <div className="rounded-[12px] bg-[var(--bg-card-subtle)] p-3">
              <p className="text-[12px] text-[var(--text-secondary)]">Kommentare</p>
              <p className="text-[19px] font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
                {formatNumber(post.metrics.comments)}
              </p>
              <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5 tabular-nums">
                {formatNumber(post.metrics.likes)} Likes
              </p>
            </div>
          </div>
        </section>

        {/* Rematch Link if posted multiple times */}
        {rematchSiblings.length > 0 && (
          <section className="ios-card p-4 space-y-2.5">
            <p className="text-[13px] font-semibold text-[var(--accent-gold)]">
              Zweite Chance (Rematch im Archiv)
            </p>
            {rematchSiblings.map((sib) => {
              const target = postsById.get(sib.videoId) || sib;
              return (
                <button
                  key={sib.videoId}
                  type="button"
                  onClick={() => onSelectPost(target)}
                  className="w-full min-h-[48px] px-3 py-2.5 rounded-[12px] bg-[var(--bg-card-subtle)] flex items-center justify-between text-left active:scale-[0.99] transition-transform"
                >
                  <div>
                    <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                      Version vom {formatBerlinDateTime(sib.publishedAt)}
                    </p>
                    <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                      {formatNumber(sib.metrics.views)} Views · {formatNumber(sib.metrics.shares)} Shares
                    </p>
                  </div>
                  <IconChevronRight size={17} className="text-[var(--text-secondary)]" />
                </button>
              );
            })}
          </section>
        )}

        {/* Primary & Secondary Actions */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <a
            href={post.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-3 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-[14px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform no-underline"
          >
            <IconExternal size={16} />
            <span>Auf TikTok öffnen</span>
          </a>

          <button
            type="button"
            onClick={handleExportCard}
            disabled={exporting}
            className="min-h-[48px] px-3 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-[14px] flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform disabled:opacity-50"
          >
            <IconExport size={16} />
            <span>{exporting ? 'Erstelle …' : 'Als Share-Card'}</span>
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
