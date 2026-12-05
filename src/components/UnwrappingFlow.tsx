import React, { useState } from 'react';
import type { ArchiveData, ArchivePost } from '../types/data';
import type { AudioPlayerController } from '../hooks/useAudioPlayer';
import { AlbumCover } from './AlbumCover';
import { IconPlay, IconPause, IconChevronRight } from './Icons';
import {
  extractQuoteTwoSentences,
  formatCompact,
  formatNumber,
  formatPercent,
} from '../utils/format';

interface UnwrappingFlowProps {
  archive: ArchiveData;
  postsById: Map<string, ArchivePost>;
  player: AudioPlayerController;
  onComplete: () => void;
}

export const UnwrappingFlow: React.FC<UnwrappingFlowProps> = ({
  archive,
  postsById,
  player,
  onComplete,
}) => {
  // 0 = Gift Card, 1 = Gesamtleistung, 2 = Stärkster 80er-Jahrgang, 3 = Gänsehaut-Moment
  const [step, setStep] = useState(0);

  const topShared = archive.replayHighlights.topSharedVideoId
    ? postsById.get(archive.replayHighlights.topSharedVideoId) || archive.posts[0]
    : archive.posts[0];

  const isPlayingTop =
    Boolean(topShared) &&
    player.currentTrack?.id === topShared.videoId &&
    player.isPlaying;

  const handlePlayTop = () => {
    if (!topShared?.previewUrl) return;
    player.playTrack({
      id: topShared.videoId,
      artist: topShared.artist,
      title: topShared.title,
      coverPath: topShared.coverPath,
      previewUrl: topShared.previewUrl,
      dominantColor: topShared.dominantColor,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-canvas)] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Heinrich 80er — Replay ’26 Einführung"
    >
      <div
        className="w-full max-w-[430px] h-[100dvh] flex flex-col justify-between px-6"
        style={{
          paddingTop: 'calc(var(--safe-top) + 20px)',
          paddingBottom: 'calc(var(--safe-bottom) + 24px)',
        }}
      >
        {/* Top bar: progress dots + skip */}
        <div className="flex items-center justify-between">
          {step > 0 ? (
            <div className="flex items-center gap-1.5" aria-label={`Schritt ${step} von 3`}>
              {[1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === step
                      ? 'w-6 bg-[var(--accent-gold)]'
                      : i < step
                      ? 'w-3 bg-[var(--text-primary)]/45'
                      : 'w-3 bg-[var(--border-strong)]'
                  }`}
                />
              ))}
            </div>
          ) : (
            <span className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--accent-gold)]">
              @heinrich80er
            </span>
          )}

          <button
            type="button"
            onClick={onComplete}
            className="touch-target px-2 text-[15px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {step === 0 ? 'Direkt zur Übersicht' : 'Überspringen'}
          </button>
        </div>

        {/* Center content */}
        <div key={step} className="my-auto py-4 animate-card-reveal">
          {step === 0 && (
            <div className="ios-card p-7 text-center flex flex-col items-center">
              {/* Matte Champagne-Gold Wax/Vinyl Seal */}
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center mb-6 border"
                style={{
                  backgroundColor: 'var(--accent-gold-soft)',
                  borderColor: 'var(--accent-gold-border)',
                }}
              >
                <div
                  className="w-12 h-12 rounded-full border flex items-center justify-center"
                  style={{ borderColor: 'var(--accent-gold)' }}
                >
                  <span
                    className="text-[15px] font-bold tracking-tight tabular-nums"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    ’26
                  </span>
                </div>
              </div>

              <span
                className="inline-block px-3.5 py-1 rounded-full text-[12px] font-semibold tracking-[0.04em] border mb-5"
                style={{
                  color: 'var(--accent-gold)',
                  backgroundColor: 'var(--accent-gold-soft)',
                  borderColor: 'var(--accent-gold-border)',
                }}
              >
                Für Heinrich · Weihnachten 2026
              </span>

              <h1 className="text-[30px] font-bold tracking-[-0.02em] text-[var(--text-primary)] leading-[1.15]">
                Heinrich 80er
              </h1>
              <p className="font-editorial italic text-[22px] text-[var(--text-secondary)] mt-1">
                Replay ’26
              </p>

              <p className="text-[16px] text-[var(--text-secondary)] mt-5 leading-[1.5] max-w-[300px]">
                Dein persönliches 80er-Musik-Archiv, die Highlights deines Jahres und 100 neue
                Song-Ideen – immer griffbereit auf dem iPhone.
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-gold)]">
                  Dein Jahr in Geschichten
                </p>
                <h2 className="font-editorial text-[32px] font-semibold leading-[1.16] text-[var(--text-primary)] mt-2">
                  {formatNumber(archive.summary.totalPosts)} Songs, die eine Ära zurückgeholt haben.
                </h2>
              </div>

              <div className="ios-card divide-y divide-[var(--border-hairline)]">
                <div className="p-4 flex items-baseline justify-between">
                  <span className="text-[15px] text-[var(--text-secondary)]">Veröffentlichte Stories</span>
                  <span className="text-[22px] font-bold tabular-nums text-[var(--text-primary)]">
                    {formatNumber(archive.summary.totalPosts)}
                  </span>
                </div>
                <div className="p-4 flex items-baseline justify-between">
                  <span className="text-[15px] text-[var(--text-secondary)]">Aktive Tage am Mikro</span>
                  <span className="text-[22px] font-bold tabular-nums text-[var(--text-primary)]">
                    {formatNumber(archive.summary.activeDays)}
                  </span>
                </div>
                <div className="p-4 flex items-baseline justify-between">
                  <span className="text-[15px] text-[var(--text-secondary)]">Gesamtreichweite</span>
                  <span className="text-[22px] font-bold tabular-nums text-[var(--text-primary)]">
                    {formatCompact(archive.summary.totalViews)}
                  </span>
                </div>
                <div className="p-4 flex items-baseline justify-between">
                  <span className="text-[15px] text-[var(--text-secondary)]">Geteilte & gespeicherte Momente</span>
                  <span className="text-[22px] font-bold tabular-nums text-[var(--text-primary)]">
                    {formatNumber(archive.summary.totalShares + archive.summary.totalSaves)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-gold)]">
                  Dein stärkster 80er-Jahrgang
                </p>
                <h2 className="font-editorial text-[32px] font-semibold leading-[1.16] text-[var(--text-primary)] mt-2">
                  Deine Wahl trifft auf das Echo der Community.
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="ios-card p-4">
                  <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Deine Wahl
                  </p>
                  <p className="text-[36px] font-bold tabular-nums tracking-tight text-[var(--text-primary)] mt-2">
                    {archive.replayHighlights.topYearByCount?.year}
                  </p>
                  <p className="text-[14px] text-[var(--text-secondary)] mt-1 tabular-nums">
                    {archive.replayHighlights.topYearByCount?.count} Songs erzählt
                  </p>
                </div>

                <div className="ios-card p-4">
                  <p className="text-[12px] font-semibold text-[var(--accent-signal-text)]">
                    Community-Echo
                  </p>
                  <p className="text-[36px] font-bold tabular-nums tracking-tight text-[var(--text-primary)] mt-2">
                    {archive.replayHighlights.topYearByEcho?.year}
                  </p>
                  <p className="text-[14px] text-[var(--text-secondary)] mt-1 tabular-nums">
                    {formatPercent(archive.replayHighlights.topYearByEcho?.avgEngagement || 0)} Ø Echo
                  </p>
                </div>
              </div>

              <p className="text-[15px] text-[var(--text-secondary)] leading-[1.5]">
                In der 80er-Dekaden-Timeline im Replay-Tab kannst du jedes einzelne Jahr von 1980
                bis 1989 antippen und alle zugehörigen Cover entdecken.
              </p>
            </div>
          )}

          {step === 3 && topShared && (
            <div className="space-y-5">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-gold)]">
                  Meistgeteilter Gänsehaut-Moment
                </p>
                <h2 className="font-editorial text-[28px] font-semibold leading-[1.18] text-[var(--text-primary)] mt-1.5">
                  {topShared.artist} – {topShared.title}
                </h2>
              </div>

              <div className="ios-card p-4 space-y-4">
                <div className="flex items-center gap-3.5">
                  <AlbumCover
                    src={topShared.coverPath}
                    alt={`${topShared.artist} – ${topShared.title}`}
                    artist={topShared.artist}
                    dominantColor={topShared.dominantColor}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[16px] font-semibold text-[var(--text-primary)] truncate">
                      {topShared.title}
                    </p>
                    <p className="text-[14px] text-[var(--text-secondary)] truncate">
                      {topShared.artist} · {topShared.releaseYear || '80er'}
                    </p>
                    <p className="text-[13px] font-semibold text-[var(--accent-signal-text)] tabular-nums mt-1">
                      {formatNumber(topShared.metrics.shares)}× geteilt ·{' '}
                      {formatCompact(topShared.metrics.views)} Views
                    </p>
                  </div>
                </div>

                <blockquote className="font-editorial italic text-[16px] leading-[1.5] text-[var(--text-primary)] border-l-2 border-[var(--accent-gold)] pl-3.5 m-0">
                  „{extractQuoteTwoSentences(topShared.story)}“
                </blockquote>

                {topShared.previewUrl && (
                  <button
                    type="button"
                    onClick={handlePlayTop}
                    className="w-full min-h-[46px] rounded-[13px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
                  >
                    {isPlayingTop ? <IconPause size={17} /> : <IconPlay size={17} />}
                    <span>{isPlayingTop ? 'Hörprobe pausieren' : '30s-Hörprobe abspielen'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Primary CTA (Thumb-friendly) */}
        <div className="pt-2">
          {step === 0 ? (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="w-full min-h-[54px] rounded-[16px] bg-[var(--accent-signal)] text-white font-semibold text-[17px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <span>Archiv öffnen</span>
              <IconChevronRight size={18} />
            </button>
          ) : step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="w-full min-h-[54px] rounded-[16px] bg-[var(--accent-signal)] text-white font-semibold text-[17px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <span>Weiter</span>
              <IconChevronRight size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="w-full min-h-[54px] rounded-[16px] bg-[var(--accent-signal)] text-white font-semibold text-[17px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <span>Zum Replay-Dashboard</span>
              <IconChevronRight size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
