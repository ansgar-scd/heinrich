import { useState, useRef, useEffect, useCallback } from 'react';
import type { PlayableTrack } from '../types/data';

export interface AudioPlayerController {
  currentTrack: PlayableTrack | null;
  queue: PlayableTrack[];
  isPlaying: boolean;
  isLoading: boolean;
  progress: number;
  currentTime: number;
  duration: number;
  error: string | null;
  playTrack: (track: PlayableTrack, queue?: PlayableTrack[]) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  closePlayer: () => void;
}

function isPermanentAppleUrl(url?: string | null): url is string {
  return Boolean(url && url.includes('apple.com') && !url.includes('dzcdn.net'));
}

function buildAudioSrc(track: PlayableTrack): string {
  if (isPermanentAppleUrl(track.previewUrl)) {
    return track.previewUrl;
  }
  const params = new URLSearchParams({
    artist: track.artist,
    title: track.title,
  });
  return `/api/preview?${params.toString()}`;
}

export function useAudioPlayer(): AudioPlayerController {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [queue, setQueue] = useState<PlayableTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [error, setError] = useState<string | null>(null);

  const queueRef = useRef<PlayableTrack[]>(queue);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const currentTrack =
    currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  const startAudioSync = useCallback((track: PlayableTrack) => {
    const audio = audioRef.current;
    if (!audio) return;

    setError(null);
    setCurrentTime(0);
    setDuration(30);
    setIsLoading(true);

    // Set src and call play() SYNCHRONOUSLY inside user tap gesture for 100% iOS Safari compatibility
    audio.src = buildAudioSrc(track);
    audio.currentTime = 0;
    const playPromise = audio.play();
    if (playPromise) {
      playPromise
        .then(() => {
          setIsLoading(false);
        })
        .catch(() => {
          setIsLoading(false);
          setIsPlaying(false);
        });
    }
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
      if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 1) {
        setDuration(audio.duration);
      }
    };
    const onPlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
      setError(null);
    };
    const onPlaying = () => {
      setIsPlaying(true);
      setIsLoading(false);
      setError(null);
    };
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentIndex((prev) => {
        if (prev + 1 < queueRef.current.length) {
          const next = queueRef.current[prev + 1];
          startAudioSync(next);
          return prev + 1;
        }
        return prev;
      });
    };
    const onError = () => {
      if (!audio.src) return;
      setIsPlaying(false);
      setIsLoading(false);
      setError('Für diesen Titel ist leider keine Hörprobe verfügbar');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [startAudioSync]);

  const playTrack = useCallback(
    (track: PlayableTrack, newQueue?: PlayableTrack[]) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (
        currentIndex >= 0 &&
        queueRef.current[currentIndex]?.id === track.id &&
        !newQueue &&
        audio.src
      ) {
        if (audio.paused) {
          audio.play().catch(() => setError('Tippe erneut zum Abspielen'));
        } else {
          audio.pause();
        }
        return;
      }

      const list = newQueue && newQueue.length > 0 ? newQueue : [track];
      const idx = Math.max(
        0,
        list.findIndex((t) => t.id === track.id)
      );
      queueRef.current = list;
      setQueue(list);
      setCurrentIndex(idx);
      startAudioSync(track);
    },
    [currentIndex, startAudioSync]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (!audio.src) {
      startAudioSync(currentTrack);
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => setError('Tippe erneut zum Abspielen'));
    } else {
      audio.pause();
    }
  }, [currentTrack, startAudioSync]);

  const nextTrack = useCallback(() => {
    if (queueRef.current.length <= 1) return;
    const nextIdx = (currentIndex + 1) % queueRef.current.length;
    const next = queueRef.current[nextIdx];
    setCurrentIndex(nextIdx);
    startAudioSync(next);
  }, [currentIndex, startAudioSync]);

  const closePlayer = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentIndex(-1);
    setQueue([]);
    setCurrentTime(0);
    setError(null);
  }, []);

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return {
    currentTrack,
    queue,
    isPlaying,
    isLoading,
    progress,
    currentTime,
    duration,
    error,
    playTrack,
    togglePlayPause,
    nextTrack,
    closePlayer,
  };
}
