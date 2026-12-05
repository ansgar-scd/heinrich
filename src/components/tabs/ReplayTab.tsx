import React, { useMemo, useState } from 'react';
import type { ArchiveData, ArchivePost, PlayableTrack, SubGenre } from '../../types/data';
import type { AudioPlayerController } from '../../hooks/useAudioPlayer';
import { AlbumCover } from '../AlbumCover';
import { SegmentedControl } from '../SegmentedControl';
import { IconPlay, IconPause, IconSparkle, IconChevronRight } from '../Icons';
import {
  formatBerlinDateShort,
  formatBerlinTime,
  formatCompact,
  formatMonthLabel,
  formatNumber,
  formatPercent,
  getGenreColor,
} from '../../utils/format';

interface ReplayTabProps {
  archive: ArchiveData;
  postsById: Map<string, ArchivePost>;
  player: AudioPlayerController;
  onOpenPost: (post: ArchivePost) => void;
  onJumpToArchiveGenre: (genre: SubGenre) => void;
  onReplayIntro: () => void;
}

type TimelineMode = 'count' | 'echo';
type RankingMode = 'views' | 'shareRate' | 'saveRate' | 'commentRate';

export const ReplayTab: React.FC<ReplayTabProps> = ({
  archive,
  postsById,
  player,
  onOpenPost,
  onJumpToArchiveGenre,
  onReplayIntro,
}) => {
  const [timelineMode, setTimelineMode] = useState<TimelineMode>('count');
  const [selectedYear, setSelectedYear] = useState<number | 'border'>(
    archive.replayHighlights.topYearByCount?.year || 1984
  );
  const [rankingMode, setRankingMode] = useState<RankingMode>('views');
  const [minViewsFilter, setMinViewsFilter] = useState<boolean>(true);

  const selectedBucket = useMemo(() => {
    if (selectedYear === 'border') return null;
    return archive.decadeTimeline.find((b) => b.year === selectedYear) || archive.decadeTimeline[0];
  }, [archive.decadeTimeline, selectedYear]);

  const selectedYearPosts = useMemo(() => {
    const ids =
      selectedYear === 'border'
        ? archive.borderCrosserVideoIds
        : selectedBucket?.videoIds || [];
    return ids.map((id) => postsById.get(id)).filter((p): p is ArchivePost => Boolean(p));
  }, [selectedYear, selectedBucket, archive.borderCrosserVideoIds, postsById]);

  const maxTimelineVal = useMemo(() => {
    const vals = archive.decadeTimeline.map((b) =>
      timelineMode === 'count' ? b.count : b.avgEngagement
    );
    return Math.max(...vals, 0.001);
  }, [archive.decadeTimeline, timelineMode]);

  const rankedPosts = useMemo(() => {
    const base = minViewsFilter
      ? archive.posts.filter((p) => p.metrics.views >= 1000)
      : archive.posts;
    const sorted = [...base].sort((a, b) => {
      if (rankingMode === 'views') return b.metrics.views - a.metrics.views;
      if (rankingMode === 'shareRate') return b.metrics.shareRate - a.metrics.shareRate;
      if (rankingMode === 'saveRate') return b.metrics.saveRate - a.metrics.saveRate;
      return b.metrics.commentRate - a.metrics.commentRate;
    });
    return sorted.slice(0, 8);
  }, [archive.posts, rankingMode, minViewsFilter]);

  const christmasPosts = useMemo(
    () =>
      archive.christmasVideoIds
        .map((id) => postsById.get(id))
        .filter((p): p is ArchivePost => Boolean(p)),
    [archive.christmasVideoIds, postsById]
  );

  const playPost = (post: ArchivePost, queuePosts?: ArchivePost[]) => {
    if (!post.previewUrl) return;
    const toTrack = (p: ArchivePost): PlayableTrack => ({
      id: p.videoId,
      artist: p.artist,
      title: p.title,
      coverPath: p.coverPath,
      previewUrl: p.previewUrl!,
      dominantColor: p.dominantColor,
    });
    const queue = queuePosts
      ? queuePosts.filter((p) => p.previewUrl).map(toTrack)
      : undefined;
    player.playTrack(toTrack(post), queue);
  };

  const playArtistMix = (videoIds: string[]) => {
    const tracks = videoIds
      .map((id) => postsById.get(id))
      .filter((p): p is ArchivePost => Boolean(p && p.previewUrl));
    if (tracks.length > 0) {
      playPost(tracks[0], tracks);
    }
  };

  const maxHourCount = Math.max(...archive.creatorDna.hourlyActivity.map((h) => h.count), 1);

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-end justify-between gap-3 pt-1">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-gold)]">
            @heinrich80er · Weihnachten ’26
          </p>
          <h1 className="text-[31px] font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-tight mt-0.5">
            Replay ’26
          </h1>
        </div>
        <button
          type="button"
          onClick={onReplayIntro}
          className="touch-target px-3.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[13px] font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 active:scale-95 transition-transform"
        >
          <IconSparkle size={14} className="text-[var(--accent-gold)]" />
          <span>Replay</span>
        </button>
      </header>

      {/* Quiet Editorial Summary Strip (No template giant-gradient numbers) */}
      <section className="ios-card px-4 py-3.5 flex items-center justify-between divide-x divide-[var(--border-hairline)]">
        <div className="pr-3">
          <p className="text-[12px] text-[var(--text-secondary)]">Geschichten</p>
          <p className="text-[20px] font-bold tabular-nums text-[var(--text-primary)]">
            {formatNumber(archive.summary.totalPosts)}
          </p>
        </div>
        <div className="px-3">
          <p className="text-[12px] text-[var(--text-secondary)]">Reichweite</p>
          <p className="text-[20px] font-bold tabular-nums text-[var(--text-primary)]">
            {formatCompact(archive.summary.totalViews)}
          </p>
        </div>
        <div className="pl-3">
          <p className="text-[12px] text-[var(--text-secondary)]">Aktive Tage</p>
          <p className="text-[20px] font-bold tabular-nums text-[var(--text-primary)]">
            {formatNumber(archive.summary.activeDays)}
          </p>
        </div>
      </section>

      {/* 1. 80er-Dekaden-Timeline (1980–1989) */}
      <section className="ios-card p-4 space-y-3.5" aria-labelledby="sec-decade">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="sec-decade" className="text-[18px] font-bold text-[var(--text-primary)]">
              80er-Dekaden-Timeline
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
              {selectedYear === 'border'
                ? `${archive.borderCrosserVideoIds.length} Grenzgänger vor 1980 oder nach 1989`
                : selectedBucket
                ? `${selectedBucket.year}: ${selectedBucket.count} Songs · ${formatPercent(
                    selectedBucket.avgEngagement
                  )} Ø Echo`
                : 'Tippe auf ein Jahr für alle Cover'}
            </p>
          </div>
          {archive.borderCrosserVideoIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setSelectedYear((prev) =>
                  prev === 'border' ? archive.replayHighlights.topYearByCount?.year || 1984 : 'border'
                )
              }
              className={`min-h-[34px] px-2.5 rounded-full text-[12px] font-semibold border transition-colors ${
                selectedYear === 'border'
                  ? 'bg-[var(--accent-signal-soft)] text-[var(--accent-signal-text)] border-[var(--accent-signal)]/40'
                  : 'bg-[var(--bg-card-subtle)] text-[var(--text-secondary)] border-transparent'
              }`}
            >
              Grenzgänger ({archive.borderCrosserVideoIds.length})
            </button>
          )}
        </div>

        <SegmentedControl
          ariaLabel="Timeline-Ansicht wählen"
          value={timelineMode}
          onChange={setTimelineMode}
          options={[
            { value: 'count', label: 'Deine Auswahl' },
            { value: 'echo', label: 'Community-Echo' },
          ]}
        />

        {/* Apple-Health-Style Interactive Bar Scrubber */}
        <div
          role="group"
          aria-label="Jahrgänge 1980 bis 1989"
          className="grid grid-cols-10 gap-1.5 items-end pt-2 h-[142px]"
        >
          {archive.decadeTimeline.map((bucket) => {
            const val = timelineMode === 'count' ? bucket.count : bucket.avgEngagement;
            const heightPct = Math.max(12, Math.round((val / maxTimelineVal) * 100));
            const isSelected = selectedYear === bucket.year;
            return (
              <button
                key={bucket.year}
                type="button"
                onClick={() => setSelectedYear(bucket.year)}
                aria-pressed={isSelected}
                aria-label={`${bucket.year}: ${bucket.count} Songs, ${formatPercent(
                  bucket.avgEngagement
                )} Engagement`}
                className="h-full flex flex-col items-center justify-end gap-1.5 group focus-visible:outline-none"
              >
                <span
                  className={`text-[11px] font-semibold tabular-nums transition-opacity ${
                    isSelected
                      ? 'text-[var(--accent-signal-text)] opacity-100'
                      : 'text-[var(--text-secondary)] opacity-75'
                  }`}
                >
                  {timelineMode === 'count' ? bucket.count : `${Math.round(bucket.avgEngagement * 100)}%`}
                </span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-[6px] rounded-b-[3px] transition-all duration-300 ${
                      isSelected
                        ? 'bg-[var(--accent-signal)]'
                        : 'bg-[var(--text-primary)]/18 group-hover:bg-[var(--text-primary)]/32'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span
                  className={`text-[11px] tabular-nums ${
                    isSelected
                      ? 'font-bold text-[var(--text-primary)]'
                      : 'font-medium text-[var(--text-secondary)]'
                  }`}
                >
                  ’{String(bucket.year).slice(-2)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Year Horizontal Cover Strip */}
        {selectedYearPosts.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-hairline)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                {selectedYear === 'border'
                  ? 'Grenzgänger-Songs'
                  : `Top-Cover aus ${selectedYear}`}
              </span>
              <span className="text-[12px] text-[var(--text-secondary)] truncate max-w-[60%]">
                #1 {selectedYearPosts[0].artist} – {selectedYearPosts[0].title}
              </span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
              {selectedYearPosts.map((post, idx) => (
                <button
                  key={post.videoId}
                  type="button"
                  onClick={() => onOpenPost(post)}
                  className="shrink-0 w-[86px] text-left group active:scale-95 transition-transform"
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
                    {idx === 0 && (
                      <span
                        className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold text-white"
                        style={{ backgroundColor: 'var(--accent-signal)' }}
                      >
                        Top
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] font-semibold text-[var(--text-primary)] truncate mt-1.5">
                    {post.title}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {post.artist}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 2. Was-wäre-wenn-Ranking */}
      <section className="ios-card p-4 space-y-3.5" aria-labelledby="sec-ranking">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 id="sec-ranking" className="text-[18px] font-bold text-[var(--text-primary)]">
              Was-wäre-wenn-Ranking
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
              Deine Top-Stories aus vier Perspektiven
            </p>
          </div>
        </div>

        <SegmentedControl
          compact
          ariaLabel="Ranking-Perspektive wählen"
          value={rankingMode}
          onChange={setRankingMode}
          options={[
            { value: 'views', label: 'Views' },
            { value: 'shareRate', label: 'Teiler' },
            { value: 'saveRate', label: 'Lieblinge' },
            { value: 'commentRate', label: 'Gespräche' },
          ]}
        />

        {/* Outlier Filter Toggle */}
        <label className="flex items-center justify-between py-1 cursor-pointer select-none">
          <span className="text-[13px] font-medium text-[var(--text-secondary)]">
            Mind. 1.000 Views (Ausreißer filtern)
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={minViewsFilter}
            onClick={() => setMinViewsFilter((v) => !v)}
            className={`relative w-[46px] h-[28px] rounded-full transition-colors ${
              minViewsFilter ? 'bg-[var(--accent-signal)]' : 'bg-[var(--border-strong)]'
            }`}
          >
            <span
              className={`absolute top-[3px] left-[3px] w-[22px] h-[22px] rounded-full bg-white shadow transition-transform duration-200 ${
                minViewsFilter ? 'translate-x-[18px]' : 'translate-x-0'
              }`}
            />
          </button>
        </label>

        {/* Apple Music Chart List */}
        <div className="divide-y divide-[var(--border-hairline)]">
          {rankedPosts.map((post, idx) => {
            const isPlaying = player.currentTrack?.id === post.videoId && player.isPlaying;
            const metricText =
              rankingMode === 'views'
                ? `${formatCompact(post.metrics.views)} Views`
                : rankingMode === 'shareRate'
                ? `${formatPercent(post.metrics.shareRate, 2)} Share-Rate`
                : rankingMode === 'saveRate'
                ? `${formatPercent(post.metrics.saveRate, 2)} Save-Rate`
                : `${formatPercent(post.metrics.commentRate, 2)} Kommentar-Rate`;

            return (
              <div key={post.videoId} className="py-2.5 flex items-center gap-3">
                <span className="w-5 text-center text-[13px] font-bold tabular-nums text-[var(--text-secondary)]">
                  {idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenPost(post)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left"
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
                      {post.artist}
                    </p>
                    <p className="text-[12px] font-semibold tabular-nums text-[var(--accent-signal-text)] mt-0.5">
                      {metricText}
                    </p>
                  </div>
                </button>
                {post.previewUrl && (
                  <button
                    type="button"
                    onClick={() => playPost(post, rankedPosts)}
                    aria-label={
                      isPlaying
                        ? `${post.title} pausieren`
                        : `30s-Hörprobe von ${post.title} abspielen`
                    }
                    className={`touch-target shrink-0 flex items-center justify-center rounded-full transition-colors ${
                      isPlaying
                        ? 'bg-[var(--accent-signal)] text-white'
                        : 'bg-[var(--bg-card-subtle)] text-[var(--text-primary)]'
                    }`}
                  >
                    {isPlaying ? <IconPause size={16} /> : <IconPlay size={16} />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Rematch-Labor („Zweite Chance“) */}
      {archive.rematches.length > 0 && (
        <section className="space-y-3" aria-labelledby="sec-rematch">
          <div className="px-1 flex items-baseline justify-between">
            <div>
              <h2 id="sec-rematch" className="text-[18px] font-bold text-[var(--text-primary)]">
                Rematch-Labor „Zweite Chance“
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)]">
                {archive.rematches.length} doppelt erzählte Songs im direkten Hook-Vergleich
              </p>
            </div>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
            {archive.rematches.map((rematch) => {
              const first = postsById.get(rematch.videoIds[0]);
              const second = postsById.get(rematch.videoIds[rematch.videoIds.length - 1]);
              if (!first || !second) return null;

              const mult = rematch.viewsMultiplier;
              const multLabel =
                mult >= 1 ? `${mult.toFixed(1).replace('.', ',')}× Reichweite` : `${(1 / mult).toFixed(1).replace('.', ',')}× bei #1`;

              return (
                <article
                  key={rematch.groupId}
                  className="ios-card shrink-0 w-[312px] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <AlbumCover
                      src={rematch.coverPath}
                      alt={`${rematch.artist} – ${rematch.title}`}
                      artist={rematch.artist}
                      dominantColor={first.dominantColor}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-bold text-[var(--text-primary)] truncate">
                        {rematch.title}
                      </p>
                      <p className="text-[13px] text-[var(--text-secondary)] truncate">
                        {rematch.artist}
                      </p>
                    </div>
                    <span
                      className="shrink-0 px-2 py-1 rounded-full text-[11px] font-bold tabular-nums border"
                      style={{
                        color: 'var(--accent-gold)',
                        backgroundColor: 'var(--accent-gold-soft)',
                        borderColor: 'var(--accent-gold-border)',
                      }}
                    >
                      {multLabel}
                    </span>
                  </div>

                  {/* Direct 1st vs 2nd comparison */}
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: '1. Versuch', post: first },
                      { label: '2. Chance', post: second },
                    ].map(({ label, post }) => (
                      <button
                        key={post.videoId}
                        type="button"
                        onClick={() => onOpenPost(post)}
                        className="rounded-[12px] bg-[var(--bg-card-subtle)] p-2.5 text-left flex flex-col justify-between gap-2 active:scale-[0.98] transition-transform"
                      >
                        <div>
                          <p className="text-[11px] font-bold text-[var(--text-secondary)]">
                            {label} · {formatBerlinDateShort(post.publishedAt)}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                            {formatBerlinTime(post.publishedAt)}
                          </p>
                          <p className="font-editorial italic text-[12px] text-[var(--text-primary)] line-clamp-3 mt-1.5 leading-snug">
                            „{post.openingSentence || post.story.slice(0, 70)}“
                          </p>
                        </div>
                        <p className="text-[12px] font-bold tabular-nums text-[var(--text-primary)] pt-1 border-t border-[var(--border-hairline)]">
                          {formatCompact(post.metrics.views)} · {formatNumber(post.metrics.shares)} ↗
                        </p>
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. Künstler-Kosmos & Klangfarben-Matrix */}
      <section className="ios-card p-4 space-y-4" aria-labelledby="sec-klangfarben">
        <div>
          <h2 id="sec-klangfarben" className="text-[18px] font-bold text-[var(--text-primary)]">
            Klangfarben-Matrix
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            Tippe auf eine Klangfarbe, um direkt im Archiv zu filtern
          </p>
        </div>

        {/* Apple-Storage-Style Stacked Proportional Bar */}
        <div
          role="img"
          aria-label="Verteilung der Sub-Genres im Archiv"
          className="w-full h-4 rounded-full overflow-hidden flex gap-[2px] bg-[var(--bg-card-subtle)]"
        >
          {archive.genres
            .filter((g) => g.count > 0)
            .map((g) => (
              <button
                key={g.name}
                type="button"
                onClick={() => onJumpToArchiveGenre(g.name)}
                aria-label={`${g.name}: ${g.count} Songs (${g.percentage} %)`}
                style={{
                  width: `${Math.max(g.percentage, 1.5)}%`,
                  backgroundColor: getGenreColor(g.name),
                }}
                className="h-full hover:opacity-85 transition-opacity"
              />
            ))}
        </div>

        {/* Interactive Legend Chips */}
        <div className="flex flex-wrap gap-2">
          {archive.genres
            .filter((g) => g.count > 0)
            .map((g) => (
              <button
                key={g.name}
                type="button"
                onClick={() => onJumpToArchiveGenre(g.name)}
                className="min-h-[36px] px-3 py-1.5 rounded-full bg-[var(--bg-card-subtle)] text-[13px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 active:scale-95 transition-transform"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: getGenreColor(g.name) }}
                />
                <span>{g.name}</span>
                <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                  {g.count}
                </span>
              </button>
            ))}
        </div>
      </section>

      {/* Deine Stammgäste (>= 3 Songs) */}
      <section className="ios-card p-4 space-y-3" aria-labelledby="sec-artists">
        <div>
          <h2 id="sec-artists" className="text-[18px] font-bold text-[var(--text-primary)]">
            Deine Stammgäste
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            {archive.regularArtists.length} Acts mit mindestens 3 eigenen Geschichten
          </p>
        </div>

        <div className="divide-y divide-[var(--border-hairline)]">
          {archive.regularArtists.slice(0, 10).map((item) => {
            const firstPost = postsById.get(item.videoIds[0]);
            const hasPlayable = item.videoIds.some((id) => postsById.get(id)?.previewUrl);
            return (
              <div key={item.artist} className="py-2.5 flex items-center gap-3">
                {/* Small overlapping cover stack */}
                <div className="flex items-center -space-x-3 shrink-0 w-[82px]">
                  {item.covers.slice(0, 3).map((cov, i) => (
                    <img
                      key={cov + i}
                      src={cov}
                      alt=""
                      loading="lazy"
                      className="w-9 h-9 rounded-[8px] object-cover border border-[var(--bg-card)] bg-[var(--bg-card-subtle)] shadow-xs"
                      style={{ zIndex: 3 - i }}
                    />
                  ))}
                  {item.covers.length === 0 && (
                    <AlbumCover src={null} alt={item.artist} artist={item.artist} size="xs" />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => firstPost && onOpenPost(firstPost)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="text-[15px] font-semibold text-[var(--text-primary)] truncate">
                    {item.artist}
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                    {item.count} Songs · {formatCompact(item.totalViews)} Views
                  </p>
                </button>

                {hasPlayable && (
                  <button
                    type="button"
                    onClick={() => playArtistMix(item.videoIds)}
                    aria-label={`30s-Mix von ${item.artist} abspielen`}
                    className="min-h-[38px] px-3 rounded-full bg-[var(--bg-card-subtle)] text-[var(--text-primary)] text-[12px] font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-transform"
                  >
                    <IconPlay size={13} />
                    <span>30s-Mix</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Creator-DNA: 24h Ring & Signatur-Formeln */}
      <section className="ios-card p-4 space-y-4" aria-labelledby="sec-dna">
        <div>
          <h2 id="sec-dna" className="text-[18px] font-bold text-[var(--text-primary)]">
            Creator-DNA
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            24-Stunden-Aktivitätsring (MEZ/MESZ) · Peak um{' '}
            <strong className="text-[var(--text-primary)] tabular-nums">
              {String(archive.creatorDna.peakHour).padStart(2, '0')}:00 Uhr
            </strong>{' '}
            ({archive.creatorDna.nightOwlPercent} % zwischen 22–06 Uhr)
          </p>
        </div>

        {/* Accessible 24h SVG Activity Ring */}
        <div className="flex items-center justify-center py-1">
          <svg
            viewBox="0 0 248 248"
            className="w-[220px] h-[220px]"
            role="img"
            aria-label={`24-Stunden-Aktivitätsring in Berliner Zeit. Spitzenstunde ${archive.creatorDna.peakHour} Uhr, ${archive.creatorDna.nightOwlPercent} Prozent Nachtposts.`}
          >
            <circle
              cx="124"
              cy="124"
              r="52"
              fill="none"
              stroke="var(--border-hairline)"
              strokeWidth="1"
            />
            {archive.creatorDna.hourlyActivity.map(({ hour, count }) => {
              const angle = (hour / 24) * Math.PI * 2 - Math.PI / 2;
              const innerR = 57;
              const len = 6 + (count / maxHourCount) * 32;
              const x1 = 124 + Math.cos(angle) * innerR;
              const y1 = 124 + Math.sin(angle) * innerR;
              const x2 = 124 + Math.cos(angle) * (innerR + len);
              const y2 = 124 + Math.sin(angle) * (innerR + len);
              const isNight = hour >= 22 || hour <= 5;
              const isPeak = hour === archive.creatorDna.peakHour;
              return (
                <line
                  key={hour}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={
                    isPeak
                      ? 'var(--accent-signal)'
                      : isNight
                      ? 'var(--accent-gold)'
                      : 'var(--text-secondary)'
                  }
                  strokeOpacity={count === 0 ? 0.2 : isPeak ? 1 : 0.78}
                  strokeWidth={isPeak ? 6 : 4.5}
                  strokeLinecap="round"
                />
              );
            })}
            {/* Clock labels placed cleanly outside max bar radius (89px) */}
            <text x="124" y="16" textAnchor="middle" fill="var(--text-secondary)" fontSize="11" fontWeight="600">
              00h
            </text>
            <text x="232" y="128" textAnchor="middle" fill="var(--text-secondary)" fontSize="11" fontWeight="600">
              06h
            </text>
            <text x="124" y="242" textAnchor="middle" fill="var(--text-secondary)" fontSize="11" fontWeight="600">
              12h
            </text>
            <text x="16" y="128" textAnchor="middle" fill="var(--text-secondary)" fontSize="11" fontWeight="600">
              18h
            </text>
            <text x="124" y="120" textAnchor="middle" fill="var(--text-primary)" fontSize="22" fontWeight="700">
              {archive.creatorDna.nightOwlPercent}%
            </text>
            <text x="124" y="138" textAnchor="middle" fill="var(--text-secondary)" fontSize="11" fontWeight="500">
              Nachtschicht
            </text>
          </svg>
        </div>

        {/* Signatur-Formeln */}
        <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2.5">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">
            Signatur-Formeln deiner Stories
          </h3>
          <div className="space-y-2">
            {archive.creatorDna.openingFormulas.slice(0, 5).map((f) => (
              <div key={f.label} className="space-y-1">
                <div className="flex justify-between text-[13px]">
                  <span className="font-medium text-[var(--text-primary)]">{f.label}</span>
                  <span className="text-[var(--text-secondary)] tabular-nums">
                    {f.count}× ({f.percentage} %)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--bg-card-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--text-primary)]/70"
                    style={{ width: `${Math.max(4, f.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Monthly Style Evolution */}
          {archive.creatorDna.monthlyStyle.length > 1 && (
            <div className="pt-2">
              <p className="text-[12px] text-[var(--text-secondary)] mb-2">
                Stil-Wandel: „Manche Songs / Manchmal …“-Anteil pro Monat
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {archive.creatorDna.monthlyStyle.map((m) => {
                  const pct = m.total > 0 ? Math.round((m.mancheSongs / m.total) * 100) : 0;
                  return (
                    <div
                      key={m.month}
                      className="rounded-[10px] bg-[var(--bg-card-subtle)] p-2 text-center"
                    >
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {formatMonthLabel(m.month)}
                      </p>
                      <p className="text-[15px] font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
                        {pct}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 6. Dezember-Special (Champagner-Gold Accent) */}
      {christmasPosts.length > 0 && (
        <section
          className="ios-card p-4 space-y-3"
          style={{ borderColor: 'var(--accent-gold-border)' }}
          aria-labelledby="sec-december"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <span
                className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border mb-1"
                style={{
                  color: 'var(--accent-gold)',
                  backgroundColor: 'var(--accent-gold-soft)',
                  borderColor: 'var(--accent-gold-border)',
                }}
              >
                Dezember-Special
              </span>
              <h2 id="sec-december" className="text-[18px] font-bold text-[var(--text-primary)]">
                Deine Weihnachts-Klassiker
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onJumpToArchiveGenre('Weihnachten')}
              className="touch-target px-2 text-[13px] font-semibold inline-flex items-center gap-0.5"
              style={{ color: 'var(--accent-gold)' }}
            >
              <span>Alle</span>
              <IconChevronRight size={15} />
            </button>
          </div>

          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {christmasPosts.map((post) => (
              <button
                key={post.videoId}
                type="button"
                onClick={() => onOpenPost(post)}
                className="shrink-0 w-[96px] text-left active:scale-95 transition-transform"
              >
                <AlbumCover
                  src={post.coverPath}
                  alt={`${post.artist} – ${post.title}`}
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
        </section>
      )}
    </div>
  );
};
