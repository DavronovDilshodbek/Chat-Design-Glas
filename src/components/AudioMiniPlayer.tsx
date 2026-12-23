import { Music, Pause, Play, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDuration } from '../utils/messengerLogic';

export interface ActiveAudioState {
  messageId: string;
  conversationId: string;
  title: string;
  subtitle: string;
  isMusicTrack: boolean;
  isPlaying: boolean;
  progressSeconds: number;
  durationSeconds: number;
  speed: 1 | 1.5 | 2;
}

interface AudioMiniPlayerProps {
  playback: ActiveAudioState;
  hasMultipleTracks: boolean;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onCycleSpeed: () => void;
  onStepTrack: (delta: -1 | 1) => void;
  onJumpToMessage: () => void;
  onClose: () => void;
}

export function AudioMiniPlayer({
  playback,
  hasMultipleTracks,
  onTogglePlay,
  onSeek,
  onCycleSpeed,
  onStepTrack,
  onJumpToMessage,
  onClose,
}: AudioMiniPlayerProps) {
  const pct =
    playback.durationSeconds > 0
      ? Math.min(100, (playback.progressSeconds / playback.durationSeconds) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      aria-label="Audio Mini Player"
      className="pointer-events-auto lg-floating-header mx-auto mt-1.5 sm:mt-2 flex w-full items-center gap-1.5 sm:gap-2.5 rounded-2xl px-2.5 py-1.5 sm:px-3 sm:py-2"
    >
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={playback.isPlaying ? 'Pause mini player' : 'Play mini player'}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white shadow-sm transition-transform active:scale-95 dark:bg-white dark:text-black"
      >
        {playback.isPlaying ? (
          <Pause className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
        )}
      </button>

      {hasMultipleTracks && (
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onStepTrack(-1)}
            aria-label="Previous audio track"
            className="hidden sm:flex h-7 w-7 items-center justify-center rounded-full text-zinc-600 hover:bg-black/8 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onStepTrack(1)}
            aria-label="Next audio track"
            className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-600 hover:bg-black/8 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onJumpToMessage}
        className="min-w-0 flex-1 text-left"
      >
        <div className="flex items-center gap-1.5">
          {playback.isMusicTrack ? (
            <Music className="h-3 w-3 shrink-0 text-zinc-700 dark:text-zinc-300" />
          ) : (
            <Volume2 className="h-3 w-3 shrink-0 text-zinc-700 dark:text-zinc-300" />
          )}
          <span className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
            {playback.title}
          </span>
          <span className="hidden sm:inline truncate text-[11px] text-zinc-500 dark:text-zinc-400">
            · {playback.subtitle}
          </span>
        </div>

        <div className="mt-1 flex items-center gap-1.5 sm:gap-2">
          <div
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(
                0,
                Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))
              );
              onSeek(ratio * playback.durationSeconds);
            }}
            className="relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-black/12 dark:bg-white/15"
          >
            <div
              style={{ width: `${pct}%` }}
              className="h-full rounded-full bg-zinc-900 transition-all duration-150 dark:bg-white"
            />
          </div>
          <span className="font-mono-tabular shrink-0 text-[10px] text-zinc-600 dark:text-zinc-400">
            {formatDuration(playback.progressSeconds)}/{formatDuration(playback.durationSeconds)}
          </span>
        </div>
      </button>

      <button
        type="button"
        onClick={onCycleSpeed}
        aria-label={`Mini player speed ${playback.speed}x`}
        className="lg-crystal-control shrink-0 rounded-full px-2 py-1 font-mono-tabular text-[10.5px] font-semibold text-zinc-800 dark:text-zinc-100"
      >
        {playback.speed}×
      </button>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close mini player"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-black/8 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  );
}
