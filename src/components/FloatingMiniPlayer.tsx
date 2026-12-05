import React from 'react';
import type { AudioPlayerController } from '../hooks/useAudioPlayer';
import { AlbumCover } from './AlbumCover';
import { IconPlay, IconPause, IconNext, IconClose } from './Icons';

interface FloatingMiniPlayerProps {
  player: AudioPlayerController;
  canOpenDetails?: boolean;
  onOpenDetails?: () => void;
}

export const FloatingMiniPlayer: React.FC<FloatingMiniPlayerProps> = ({
  player,
  canOpenDetails = false,
  onOpenDetails,
}) => {
  const {
    currentTrack,
    isPlaying,
    isLoading,
    progress,
    queue,
    error,
    togglePlayPause,
    nextTrack,
    closePlayer,
  } = player;

  if (!currentTrack) return null;

  return (
    <div
      role="region"
      aria-label="Hörprobe Mini-Player"
      className="fixed left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 px-3 animate-card-reveal"
      style={{ bottom: 'calc(var(--safe-bottom) + 78px)' }}
    >
      <div className="liquid-glass rounded-[18px] overflow-hidden">
        <div className="flex items-center gap-2 px-2.5 py-2">
          {canOpenDetails && onOpenDetails ? (
            <button
              type="button"
              onClick={onOpenDetails}
              aria-label={`Liner Notes für ${currentTrack.artist} – ${currentTrack.title} öffnen`}
              className="min-w-0 flex-1 flex items-center gap-2.5 text-left rounded-[12px] active:opacity-75 transition-opacity"
            >
              <AlbumCover
                src={currentTrack.coverPath}
                alt={`${currentTrack.artist} – ${currentTrack.title}`}
                artist={currentTrack.artist}
                dominantColor={currentTrack.dominantColor}
                size="xs"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate leading-tight">
                  {currentTrack.title}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)] truncate leading-tight mt-0.5">
                  {error
                    ? error
                    : isLoading
                    ? `${currentTrack.artist} · Lade Hörprobe …`
                    : `${currentTrack.artist} · Liner Notes öffnen`}
                </p>
              </div>
            </button>
          ) : (
            <div className="min-w-0 flex-1 flex items-center gap-2.5">
              <AlbumCover
                src={currentTrack.coverPath}
                alt={`${currentTrack.artist} – ${currentTrack.title}`}
                artist={currentTrack.artist}
                dominantColor={currentTrack.dominantColor}
                size="xs"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate leading-tight">
                  {currentTrack.title}
                </p>
                <p className="text-[12px] text-[var(--text-secondary)] truncate leading-tight mt-0.5">
                  {error
                    ? error
                    : isLoading
                    ? `${currentTrack.artist} · Lade Hörprobe …`
                    : `${currentTrack.artist} · 30s-Hörprobe`}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? 'Hörprobe pausieren' : 'Hörprobe abspielen'}
              className="touch-target flex items-center justify-center rounded-full text-[var(--text-primary)] active:scale-95 transition-transform"
            >
              {isPlaying ? <IconPause size={20} /> : <IconPlay size={20} />}
            </button>
            {queue.length > 1 && (
              <button
                type="button"
                onClick={nextTrack}
                aria-label="Nächster Track"
                className="touch-target flex items-center justify-center rounded-full text-[var(--text-primary)] active:scale-95 transition-transform"
              >
                <IconNext size={18} />
              </button>
            )}
            <button
              type="button"
              onClick={closePlayer}
              aria-label="Player schließen"
              className="w-9 h-11 flex items-center justify-center rounded-full text-[var(--text-secondary)] active:scale-95 transition-transform"
            >
              <IconClose size={16} />
            </button>
          </div>
        </div>
        {/* Subtle progress bar */}
        <div className="h-[2.5px] w-full bg-[var(--border-hairline)]">
          <div
            className="h-full bg-[var(--accent-signal)] transition-[width] duration-150 ease-linear"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
