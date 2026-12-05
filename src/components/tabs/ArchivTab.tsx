import React, { useEffect, useMemo, useState } from 'react';
import type { ArchiveData, ArchivePost, SubGenre } from '../../types/data';
import type { AudioPlayerController } from '../../hooks/useAudioPlayer';
import { AlbumCover } from '../AlbumCover';
import { BottomSheet } from '../BottomSheet';
import {
  IconSearch,
  IconSliders,
  IconGrid,
  IconList,
  IconPlay,
  IconPause,
  IconClose,
} from '../Icons';
import { formatBerlinDate, formatCompact, formatPercent, getGenreColor } from '../../utils/format';

interface ArchivTabProps {
  archive: ArchiveData;
  player: AudioPlayerController;
  initialGenreFilter: SubGenre | null;
  onClearInitialGenre: () => void;
  onOpenPost: (post: ArchivePost) => void;
}

type SortKey = 'date_desc' | 'views_desc' | 'share_rate' | 'save_rate';
type ViewMode = 'grid' | 'list';

export const ArchivTab: React.FC<ArchivTabProps> = ({
  archive,
  player,
  initialGenreFilter,
  onClearInitialGenre,
  onOpenPost,
}) => {
  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState<SubGenre | 'all'>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('date_desc');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  useEffect(() => {
    if (initialGenreFilter) {
      setSelectedGenre(initialGenreFilter);
      onClearInitialGenre();
    }
  }, [initialGenreFilter, onClearInitialGenre]);

  const availableYears = useMemo(() => {
    const set = new Set<number>();
    for (const p of archive.posts) {
      if (p.releaseYear) set.add(p.releaseYear);
    }
    return [...set].sort((a, b) => a - b);
  }, [archive.posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = archive.posts.filter((p) => {
      if (selectedGenre !== 'all' && p.subGenre !== selectedGenre) return false;
      if (selectedYear !== 'all' && String(p.releaseYear) !== selectedYear) return false;
      if (q) {
        const hay = `${p.artist} ${p.title} ${p.releaseYear || ''} ${p.subGenre} ${p.story} ${p.hashtags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === 'date_desc') {
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      }
      if (sortBy === 'views_desc') return b.metrics.views - a.metrics.views;
      if (sortBy === 'share_rate') return b.metrics.shareRate - a.metrics.shareRate;
      return b.metrics.saveRate - a.metrics.saveRate;
    });
    return sorted;
  }, [archive.posts, query, selectedGenre, selectedYear, sortBy]);

  const activeFilterCount =
    (selectedGenre !== 'all' ? 1 : 0) +
    (selectedYear !== 'all' ? 1 : 0) +
    (sortBy !== 'date_desc' ? 1 : 0);

  const resetFilters = () => {
    setSelectedGenre('all');
    setSelectedYear('all');
    setSortBy('date_desc');
  };

  const playPost = (e: React.MouseEvent, post: ArchivePost) => {
    e.stopPropagation();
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

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-end justify-between gap-2 pt-1">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Vinyl-Archiv
          </p>
          <h1 className="text-[31px] font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-tight mt-0.5">
            Archiv
          </h1>
        </div>

        {/* View Toggle (Grid / List) + Filter Sheet button */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'grid' ? 'list' : 'grid'))}
            aria-label={viewMode === 'grid' ? 'Zur Listenansicht wechseln' : 'Zur Cover-Wall wechseln'}
            className="touch-target flex items-center justify-center rounded-full bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--text-primary)] active:scale-95 transition-transform"
          >
            {viewMode === 'grid' ? <IconList size={18} /> : <IconGrid size={18} />}
          </button>

          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            aria-label="Filter und Sortierung öffnen"
            className={`touch-target relative flex items-center justify-center rounded-full border active:scale-95 transition-transform ${
              activeFilterCount > 0
                ? 'bg-[var(--accent-signal-soft)] border-[var(--accent-signal)]/40 text-[var(--accent-signal-text)]'
                : 'bg-[var(--bg-card)] border-[var(--border-hairline)] text-[var(--text-primary)]'
            }`}
          >
            <IconSliders size={18} />
            {activeFilterCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[var(--accent-signal)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Prominent Instant Fulltext Search */}
      <div className="relative">
        <IconSearch
          size={17}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Interpret, Song, Jahr oder Story (z. B. „Vampir“) …"
          aria-label="Im gesamten 80er-Archiv suchen"
          className="w-full min-h-[46px] pl-10 pr-10 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[16px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent-signal)] outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Suche leeren"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full text-[var(--text-secondary)]"
          >
            <IconClose size={15} />
          </button>
        )}
      </div>

      {/* Active filter chips & count */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-[13px] font-medium text-[var(--text-secondary)] tabular-nums">
          {filteredPosts.length} {filteredPosts.length === 1 ? 'Geschichte' : 'Geschichten'}
        </p>

        {activeFilterCount > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {selectedGenre !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedGenre('all')}
                className="px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[var(--accent-signal-soft)] text-[var(--accent-signal-text)] inline-flex items-center gap-1"
              >
                <span>{selectedGenre}</span>
                <IconClose size={11} />
              </button>
            )}
            {selectedYear !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedYear('all')}
                className="px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[var(--accent-signal-soft)] text-[var(--accent-signal-text)] inline-flex items-center gap-1 tabular-nums"
              >
                <span>{selectedYear}</span>
                <IconClose size={11} />
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="text-[12px] font-semibold text-[var(--text-secondary)] underline px-1"
            >
              Zurücksetzen
            </button>
          </div>
        )}
      </div>

      {/* Empty state */}
      {filteredPosts.length === 0 ? (
        <div className="ios-card p-8 text-center space-y-3">
          <p className="text-[17px] font-semibold text-[var(--text-primary)]">
            Keine passende Story gefunden
          </p>
          <p className="text-[14px] text-[var(--text-secondary)]">
            Passe deinen Suchbegriff an oder setze die aktiven Filter zurück.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              resetFilters();
            }}
            className="min-h-[44px] px-5 rounded-[12px] bg-[var(--accent-signal)] text-white text-[15px] font-semibold"
          >
            Alle Stories zeigen
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* Cover-Wall (3 columns on iPhone, crisp square vinyl covers) */
        <div className="grid grid-cols-3 gap-2.5">
          {filteredPosts.map((post) => (
            <button
              key={post.videoId}
              type="button"
              onClick={() => onOpenPost(post)}
              className="text-left group active:scale-[0.97] transition-transform"
            >
              <div className="relative">
                <AlbumCover
                  src={post.coverPath}
                  alt={`${post.artist} – ${post.title}`}
                  artist={post.artist}
                  dominantColor={post.dominantColor}
                  size="full"
                  className="!rounded-[12px]"
                />
                {post.releaseYear && (
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/72 text-white text-[10px] font-bold tabular-nums">
                    {post.releaseYear}
                  </span>
                )}
              </div>
              <p className="text-[12px] font-semibold text-[var(--text-primary)] truncate mt-1.5 leading-tight">
                {post.title}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] truncate leading-tight mt-0.5">
                {post.artist}
              </p>
            </button>
          ))}
        </div>
      ) : (
        /* Compact List View */
        <div className="ios-card divide-y divide-[var(--border-hairline)] overflow-hidden">
          {filteredPosts.map((post) => {
            const isPlaying = player.currentTrack?.id === post.videoId && player.isPlaying;
            return (
              <div
                key={post.videoId}
                onClick={() => onOpenPost(post)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenPost(post);
                  }
                }}
                className="p-3 flex items-center gap-3 cursor-pointer active:bg-[var(--bg-card-subtle)] transition-colors"
              >
                <AlbumCover
                  src={post.coverPath}
                  alt={`${post.artist} – ${post.title}`}
                  artist={post.artist}
                  dominantColor={post.dominantColor}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-[var(--text-primary)] truncate">
                    {post.title}
                  </p>
                  <p className="text-[13px] text-[var(--text-secondary)] truncate">
                    {post.artist} {post.releaseYear ? `· ${post.releaseYear}` : ''}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] tabular-nums mt-0.5">
                    {formatBerlinDate(post.publishedAt)} · {formatCompact(post.metrics.views)} Views ·{' '}
                    {formatPercent(post.metrics.shareRate, 1)} Shares
                  </p>
                </div>
                {post.previewUrl && (
                  <button
                    type="button"
                    onClick={(e) => playPost(e, post)}
                    aria-label={isPlaying ? 'Pausieren' : `${post.title} anhören`}
                    className={`touch-target shrink-0 flex items-center justify-center rounded-full ${
                      isPlaying
                        ? 'bg-[var(--accent-signal)] text-white'
                        : 'bg-[var(--bg-card-subtle)] text-[var(--text-primary)]'
                    }`}
                  >
                    {isPlaying ? <IconPause size={15} /> : <IconPlay size={15} />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Filter & Sort Bottom Sheet */}
      <BottomSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter & Sortierung"
        subtitle={`${filteredPosts.length} passende Geschichten`}
      >
        <div className="space-y-5 pb-2">
          {/* Sort */}
          <div className="space-y-2">
            <h3 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
              Sortieren nach
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['date_desc', 'Neueste zuerst'],
                  ['views_desc', 'Meiste Views'],
                  ['share_rate', 'Höchste Share-Rate'],
                  ['save_rate', 'Höchste Save-Rate'],
                ] as [SortKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSortBy(key)}
                  className={`min-h-[44px] px-3 rounded-[12px] text-[14px] font-semibold border transition-colors ${
                    sortBy === key
                      ? 'bg-[var(--accent-signal-soft)] border-[var(--accent-signal)] text-[var(--accent-signal-text)]'
                      : 'bg-[var(--bg-card)] border-[var(--border-hairline)] text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-Genre */}
          <div className="space-y-2">
            <h3 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
              Klangfarbe (Sub-Genre)
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedGenre('all')}
                className={`min-h-[38px] px-3 rounded-full text-[13px] font-semibold border ${
                  selectedGenre === 'all'
                    ? 'bg-[var(--accent-signal)] text-white border-transparent'
                    : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                }`}
              >
                Alle Genres
              </button>
              {archive.genres
                .filter((g) => g.count > 0)
                .map((g) => (
                  <button
                    key={g.name}
                    type="button"
                    onClick={() => setSelectedGenre(g.name)}
                    className={`min-h-[38px] px-3 rounded-full text-[13px] font-semibold border inline-flex items-center gap-1.5 ${
                      selectedGenre === g.name
                        ? 'bg-[var(--accent-signal)] text-white border-transparent'
                        : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor:
                          selectedGenre === g.name ? '#FFFFFF' : getGenreColor(g.name),
                      }}
                    />
                    <span>{g.name}</span>
                  </button>
                ))}
            </div>
          </div>

          {/* Year */}
          <div className="space-y-2">
            <h3 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
              Erscheinungsjahr
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedYear('all')}
                className={`min-h-[38px] px-3 rounded-full text-[13px] font-semibold border ${
                  selectedYear === 'all'
                    ? 'bg-[var(--accent-signal)] text-white border-transparent'
                    : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                }`}
              >
                Alle Jahre
              </button>
              {availableYears.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setSelectedYear(String(y))}
                  className={`min-h-[38px] px-3 rounded-full text-[13px] font-semibold tabular-nums border ${
                    selectedYear === String(y)
                      ? 'bg-[var(--accent-signal)] text-white border-transparent'
                      : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[48px] rounded-[14px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px]"
            >
              Zurücksetzen
            </button>
            <button
              type="button"
              onClick={() => setFilterSheetOpen(false)}
              className="min-h-[48px] rounded-[14px] bg-[var(--accent-signal)] text-white font-semibold text-[15px]"
            >
              Fertig
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
