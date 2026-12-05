import { useState, useRef, useEffect, useCallback } from 'react';
import type { PlayableTrack } from '../types/data';

export interface AudioPlayerController {
  currentTrack: PlayableTrack | null;
  queue: PlayableTrack[];
  isPlaying: boolean;
  progress: number;
  currentTime: number;
  duration: number;
  error: string | null;
  playTrack: (track: PlayableTrack, queue?: PlayableTrack[]) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  closePlayer: () => void;
}

export function useAudioPlayer(): AudioPlayerController {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [queue, setQueue] = useState<PlayableTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [error, setError] = useState<string | null>(null);

  const currentTrack = currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.crossOrigin = 'anonymous';
    audioRef.current = audio;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
      if (audio.duration && Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };
    const onPlay = () => {
      setIsPlaying(true);
      setError(null);
    };
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentIndex((prev) => {
        if (prev + 1 < queueRef.current.length) {
          const next = queueRef.current[prev + 1];
          audio.src = next.previewUrl;
          audio.play().catch(() => setIsPlaying(false));
          return prev + 1;
        }
        return prev;
      });
    };
    const onError = () => {
      setIsPlaying(false);
      setError('Hörprobe aktuell nicht erreichbar');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, []);

  const queueRef = useRef<PlayableTrack[]>(queue);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const playTrack = useCallback((track: PlayableTrack, newQueue?: PlayableTrack[]) => {
    const audio = audioRef.current;
    if (!audio || !track.previewUrl) return;

    // If tapping currently playing track, toggle pause/play
    if (
      currentIndex >= 0 &&
      queueRef.current[currentIndex]?.id === track.id &&
      !newQueue
    ) {
      if (audio.paused) {
        audio.play().catch(() => setError('Wiedergabe blockiert'));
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
    setCurrentTime(0);
    setDuration(30);
    setError(null);

    audio.src = track.previewUrl;
    audio.currentTime = 0;
    audio.play().catch(() => {
      setIsPlaying(false);
      setError('Tippe erneut zum Abspielen');
    });
  }, [currentIndex]);

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      audio.play().catch(() => setError('Wiedergabe blockiert'));
    } else {
      audio.pause();
    }
  }, [currentTrack]);

  const nextTrack = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || queueRef.current.length <= 1) return;
    const nextIdx = (currentIndex + 1) % queueRef.current.length;
    const next = queueRef.current[nextIdx];
    setCurrentIndex(nextIdx);
    setCurrentTime(0);
    setError(null);
    audio.src = next.previewUrl;
    audio.play().catch(() => setIsPlaying(false));
  }, [currentIndex]);

  const closePlayer = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setIsPlaying(false);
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
