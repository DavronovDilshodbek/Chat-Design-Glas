import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  BellOff,
  Check,
  CheckCheck,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Forward,
  MapPin,
  MessageSquare,
  Music,
  Pause,
  Phone,
  PhoneOff,
  Pin,
  Play,
  Quote,
  Reply,
  Timer,
  TrendingUp,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { Message, MessageAttachment } from '../types/messenger';
import {
  formatCallEventLabel,
  formatDuration,
  formatMessageTime,
} from '../utils/messengerLogic';
import type { ActiveAudioState } from './AudioMiniPlayer';
import { RichMessageText } from './RichMessageText';

const DEFAULT_WAVEFORM = [
  0.28, 0.56, 0.84, 0.48, 0.92, 0.66, 0.4, 0.74, 0.88, 0.52,
  0.34, 0.78, 0.6, 0.45, 0.84, 0.58, 0.36, 0.72, 0.5, 0.3,
];

export function CallEventPill({ message }: { message: Message }) {
  const info = message.callEvent ?? {
    mode: 'audio' as const,
    direction: 'outgoing' as const,
    durationSeconds: 0,
    status: 'completed' as const,
  };
  const label = formatCallEventLabel(info);
  const isMissedOrEnded =
    info.status === 'cancelled' ||
    info.status === 'declined' ||
    info.status === 'missed' ||
    info.durationSeconds <= 0;

  return (
    <div id={`msg-${message.id}`} className="my-4 flex justify-center">
      <div className="lg-crystal-control inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[11.5px] font-medium text-zinc-800 dark:text-zinc-200">
        {info.direction === 'incoming' ? (
          <ArrowDownLeft className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-300 stroke-[1.9]" />
        ) : (
          <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-300 stroke-[1.9]" />
        )}
        {isMissedOrEnded ? (
          <PhoneOff className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 stroke-[1.7]" />
        ) : info.mode === 'video' ? (
          <Video className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100 stroke-[1.7]" />
        ) : (
          <Phone className="h-3.5 w-3.5 text-zinc-900 dark:text-zinc-100 stroke-[1.7]" />
        )}
        <span>{label}</span>
        <span aria-hidden="true" className="text-zinc-400 dark:text-zinc-500">
          ·
        </span>
        <span className="font-mono-tabular text-[10.5px] text-zinc-500 dark:text-zinc-400">
          {formatMessageTime(message.timestamp)}
        </span>
      </div>
    </div>
  );
}

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  isFirstInGroup: boolean;
  isLastInGroup: boolean;
  showTimestampRow: boolean;
  showSenderName?: boolean;
  isChannelPost?: boolean;
  currentUserId: string;
  doubleTapReaction?: string;
  searchHighlight?: string;
  isHighlighted?: boolean;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  isContextMenuOpen: boolean;
  activeAudioPlayback?: ActiveAudioState | null;
  onOpenContextMenu: (messageId: string) => void;
  onCloseContextMenu: () => void;
  onToggleSelect: (messageId: string) => void;
  onVotePoll?: (messageId: string, optionId: string) => void;
  onToggleReaction: (messageId: string, symbol: string) => void;
  onSwipeReply?: (message: Message, quotedText?: string) => void;
  onOpenLightbox: (url: string, title?: string, viewOnceMessageId?: string) => void;
  onOpenDocument?: (attachment: MessageAttachment) => void;
  onOpenVideoModal?: (attachment: MessageAttachment) => void;
  onConsumeViewOnce?: (messageId: string) => void;
  onPlayAudio?: (message: Message, startSeconds?: number) => void;
  onSeekAudio?: (messageId: string, seconds: number) => void;
  onCycleAudioSpeed?: () => void;
  onOpenChannelComments?: (message: Message) => void;
  onOpenChannelStats?: (message: Message) => void;
}

export function MessageBubble({
  message,
  isOwn,
  isFirstInGroup,
  isLastInGroup,
  showTimestampRow,
  showSenderName = false,
  isChannelPost = false,
  currentUserId,
  doubleTapReaction = '♡',
  searchHighlight = '',
  isHighlighted = false,
  isSelectionMode = false,
  isSelected = false,
  isContextMenuOpen,
  activeAudioPlayback,
  onOpenContextMenu,
  onCloseContextMenu,
  onToggleSelect,
  onVotePoll,
  onToggleReaction,
  onSwipeReply,
  onOpenLightbox,
  onOpenDocument,
  onOpenVideoModal,
  onConsumeViewOnce,
  onPlayAudio,
  onSeekAudio,
  onCycleAudioSpeed,
  onOpenChannelComments,
  onOpenChannelStats,
}: MessageBubbleProps) {
  const [imgError, setImgError] = useState(false);
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<string | null>(null);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const [showReactionBurst, setShowReactionBurst] = useState(false);

  const isGlobalAudioTarget = activeAudioPlayback?.messageId === message.id;
  const isPlayingAudio = isGlobalAudioTarget ? activeAudioPlayback.isPlaying : false;
  const audioProgress = isGlobalAudioTarget ? activeAudioPlayback.progressSeconds : 0;
  const playbackSpeed = isGlobalAudioTarget ? activeAudioPlayback.speed : 1;
  const totalAudioDuration = message.attachment?.durationSeconds ?? 18;

  // Long-press, swipe-to-reply, & waveform scrub refs
  const longPressTimerRef = useRef<number | null>(null);
  const clickDelayTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number; allowSwipe: boolean } | null>(null);
  const longPressTriggeredRef = useRef(false);
  const swipeTriggeredRef = useRef(false);
  const isScrubbingWaveformRef = useRef(false);
  const waveformBarRef = useRef<HTMLDivElement>(null);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pressOriginRef.current = null;
  };

  useEffect(() => {
    return () => {
      clearLongPress();
      if (clickDelayTimerRef.current !== null) {
        window.clearTimeout(clickDelayTimerRef.current);
      }
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isSelectionMode || e.button === 2) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a') || target.closest('pre')) return;
    longPressTriggeredRef.current = false;
    swipeTriggeredRef.current = false;
    clearLongPress();

    const insideRichText = Boolean(target.closest('[data-rich-text]'));
    const allowSwipe = e.pointerType === 'touch' || !insideRichText;
    pressOriginRef.current = { x: e.clientX, y: e.clientY, allowSwipe };

    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      onOpenContextMenu(message.id);
      longPressTimerRef.current = null;
    }, 380);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pressOriginRef.current) return;
    const dx = e.clientX - pressOriginRef.current.x;
    const dy = e.clientY - pressOriginRef.current.y;
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    }
    if (
      pressOriginRef.current.allowSwipe &&
      onSwipeReply &&
      Math.abs(dx) > 14 &&
      Math.abs(dx) > Math.abs(dy) * 1.3
    ) {
      const clamped = Math.max(-72, Math.min(72, dx));
      setSwipeOffsetX(clamped);
    }
  };

  const handlePointerUp = () => {
    if (Math.abs(swipeOffsetX) >= 46 && onSwipeReply) {
      swipeTriggeredRef.current = true;
      onSwipeReply(message);
    }
    setSwipeOffsetX(0);
    clearLongPress();
  };

  const handleCheckTextSelection = () => {
    const sel = window.getSelection()?.toString().trim() ?? '';
    if (sel.length >= 2 && sel.length <= 240) {
      setSelectedQuote(sel);
    } else {
      setSelectedQuote(null);
    }
  };

  const handleBubbleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isSelectionMode) return;
    if (longPressTriggeredRef.current || swipeTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      swipeTriggeredRef.current = false;
      return;
    }
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) return;
    const selection = window.getSelection()?.toString();
    if (selection && selection.length > 0) return;
    e.stopPropagation();

    if (e.detail >= 2) {
      if (clickDelayTimerRef.current !== null) {
        window.clearTimeout(clickDelayTimerRef.current);
        clickDelayTimerRef.current = null;
      }
      return;
    }

    if (isContextMenuOpen) {
      onCloseContextMenu();
      return;
    }

    if (clickDelayTimerRef.current !== null) {
      window.clearTimeout(clickDelayTimerRef.current);
    }
    clickDelayTimerRef.current = window.setTimeout(() => {
      clickDelayTimerRef.current = null;
      onOpenContextMenu(message.id);
    }, 170);
  };

  const handleBubbleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isSelectionMode) return;
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a')) return;
    e.stopPropagation();
    if (clickDelayTimerRef.current !== null) {
      window.clearTimeout(clickDelayTimerRef.current);
      clickDelayTimerRef.current = null;
    }
    onToggleReaction(message.id, doubleTapReaction);
    setShowReactionBurst(true);
    window.setTimeout(() => setShowReactionBurst(false), 620);
  };

  const scrubWaveformAtClientX = (clientX: number) => {
    const el = waveformBarRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const targetSeconds = ratio * totalAudioDuration;
    if (isGlobalAudioTarget && onSeekAudio) {
      onSeekAudio(message.id, targetSeconds);
    } else if (onPlayAudio) {
      onPlayAudio(message, targetSeconds);
    }
  };

  const radiusClass = isOwn
    ? [
        'rounded-[22px]',
        !isFirstInGroup ? 'rounded-tr-[8px]' : '',
        !isLastInGroup ? 'rounded-br-[8px]' : 'rounded-br-[6px]',
      ].join(' ')
    : [
        'rounded-[22px]',
        !isFirstInGroup ? 'rounded-tl-[8px]' : '',
        !isLastInGroup ? 'rounded-bl-[8px]' : 'rounded-bl-[6px]',
      ].join(' ');

  const subcardClass = isOwn
    ? 'border-white/18 bg-black/25 text-white'
    : 'border-white/75 bg-white/40 text-zinc-900 dark:border-white/12 dark:bg-black/30 dark:text-zinc-100';

  const subcardMutedText = isOwn
    ? 'text-zinc-300'
    : 'text-zinc-600 dark:text-zinc-400';

  const waveformBars =
    message.attachment?.waveform && message.attachment.waveform.length >= 16
      ? message.attachment.waveform.slice(0, 20)
      : DEFAULT_WAVEFORM;

  const poll = message.attachment?.type === 'poll' ? message.attachment.poll : undefined;
  const totalPollVotes = poll
    ? poll.options.reduce((acc, opt) => acc + opt.voterIds.length, 0)
    : 0;
  const userHasVotedPoll = poll
    ? poll.options.some((o) => o.voterIds.includes(currentUserId))
    : false;

  const att = message.attachment;
  const isViewOnceLocked = Boolean(att?.isViewOnce && !att?.viewOnceConsumed);
  const isViewOnceBurned = Boolean(att?.isViewOnce && att?.viewOnceConsumed);

  return (
    <motion.div
      id={`msg-${message.id}`}
      layout="position"
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className={`group relative flex flex-col ${
        isOwn ? 'items-end' : 'items-start'
      } ${isFirstInGroup ? 'mt-3' : 'mt-1'} ${
        isContextMenuOpen ? 'z-30' : 'z-0'
      }`}
    >
      {/* Floating Partial Quote Button when user selects text inside bubble */}
      <AnimatePresence>
        {selectedQuote && onSwipeReply && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 4, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.92 }}
            onClick={(e) => {
              e.stopPropagation();
              onSwipeReply(message, selectedQuote);
              setSelectedQuote(null);
              window.getSelection()?.removeAllRanges();
            }}
            className="lg-popover mb-1.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-zinc-900 dark:text-white"
          >
            <Quote className="h-3 w-3" />
            <span>Quote selection</span>
          </motion.button>
        )}
      </AnimatePresence>

      <div
        className={`relative flex w-full items-center gap-2.5 ${
          isOwn ? 'justify-end' : 'justify-start'
        }`}
      >
        {/* Progressive Elastic Swipe-to-Reply Visual Indicator */}
        {Math.abs(swipeOffsetX) > 6 && (
          <div
            aria-hidden="true"
            style={{
              opacity: Math.min(1, Math.abs(swipeOffsetX) / 38),
              transform: `translateY(-50%) scale(${(0.55 + Math.min(1, Math.abs(swipeOffsetX) / 46) * 0.5).toFixed(2)})`,
            }}
            className={`absolute top-1/2 flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 ${
              swipeOffsetX < 0 ? 'right-2' : 'left-2'
            } ${
              Math.abs(swipeOffsetX) >= 46
                ? 'bg-zinc-900 text-white shadow-md dark:bg-white dark:text-black'
                : 'lg-crystal-control text-zinc-900 dark:text-white'
            }`}
          >
            <Reply className="h-4 w-4" />
          </div>
        )}

        {isSelectionMode && (
          <button
            type="button"
            onClick={() => onToggleSelect(message.id)}
            aria-label={isSelected ? 'Deselect message' : 'Select message'}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-700 transition-transform active:scale-90 dark:text-zinc-200"
          >
            {isSelected ? (
              <CheckCircle2 className="h-5 w-5 fill-zinc-900 text-white dark:fill-white dark:text-black" />
            ) : (
              <Circle className="h-5 w-5 stroke-[1.6] text-zinc-400 dark:text-zinc-500" />
            )}
          </button>
        )}

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onClick={handleBubbleClick}
          onDoubleClick={handleBubbleDoubleClick}
          onMouseUp={handleCheckTextSelection}
          onKeyUp={handleCheckTextSelection}
          onContextMenu={(e) => {
            if (isSelectionMode) return;
            e.preventDefault();
            e.stopPropagation();
            if (clickDelayTimerRef.current !== null) {
              window.clearTimeout(clickDelayTimerRef.current);
              clickDelayTimerRef.current = null;
            }
            onOpenContextMenu(message.id);
          }}
          style={{
            transform: swipeOffsetX !== 0 ? `translateX(${swipeOffsetX}px)` : undefined,
          }}
          className={`relative flex max-w-[86%] sm:max-w-[78%] lg:max-w-[68%] items-end transition-transform duration-150 ${
            isOwn ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          {/* Main Optical Glass Message Bubble */}
          <div
            className={`relative w-full min-w-0 cursor-pointer select-text px-3.5 py-2 sm:px-4 sm:py-2.5 text-[14.5px] leading-[1.46] tracking-[-0.005em] transition-all ${radiusClass} ${
              isOwn
                ? 'lg-bubble-sent text-white'
                : 'lg-bubble-received text-zinc-900 dark:text-zinc-100'
            } ${
              isContextMenuOpen
                ? 'scale-[0.985] ring-2 ring-zinc-900/25 dark:ring-white/45'
                : isHighlighted
                  ? 'ring-2 ring-zinc-900/55 ring-offset-2 ring-offset-transparent dark:ring-white/70'
                  : ''
            }`}
          >
            {isSelectionMode && (
              <button
                type="button"
                onClick={() => onToggleSelect(message.id)}
                aria-label="Toggle message selection"
                className="absolute inset-0 z-20 rounded-[inherit]"
              />
            )}

            {/* Double-Tap Reaction Kinetic Multi-Particle Burst Overlay */}
            <AnimatePresence>
              {showReactionBurst && (
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
                >
                  {[
                    { x: -24, y: -22, delay: 0 },
                    { x: 24, y: -20, delay: 0.03 },
                    { x: -22, y: 18, delay: 0.04 },
                    { x: 22, y: 18, delay: 0.02 },
                  ].map((spark, si) => (
                    <motion.span
                      key={si}
                      initial={{ opacity: 0.95, scale: 0.4, x: 0, y: 0 }}
                      animate={{ opacity: 0, scale: 1.15, x: spark.x, y: spark.y }}
                      transition={{ duration: 0.44, delay: spark.delay, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)]"
                    />
                  ))}
                  <motion.span
                    initial={{ opacity: 0, scale: 0.35, y: 6 }}
                    animate={{ opacity: [0, 1, 1, 0], scale: [0.35, 1.32, 1.12, 1.4], y: [6, -10, -14, -24] }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/65 bg-black/65 text-lg text-white shadow-xl backdrop-blur-md"
                  >
                    {doubleTapReaction}
                  </motion.span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Group Sender Name */}
            {showSenderName && !isOwn && message.senderName && (
              <div className="mb-1 text-[11.5px] font-semibold tracking-[-0.01em] text-zinc-700 dark:text-zinc-300">
                {message.senderName}
              </div>
            )}

            {/* Forwarded Header */}
            {message.forwardedFrom && (
              <div
                className={`mb-1.5 flex items-center gap-1 text-[11px] font-medium ${
                  isOwn ? 'text-zinc-300' : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Forward className="h-3 w-3 stroke-[1.8]" />
                <span>Forwarded from {message.forwardedFrom}</span>
              </div>
            )}

            {/* Reply / Partial Quote Inside Bubble */}
            {message.replyTo && (
              <div
                className={`mb-2 rounded-xl border px-3 py-2 text-xs ${subcardClass}`}
              >
                <div
                  className={`font-display font-semibold ${
                    isOwn ? 'text-white' : 'text-zinc-900 dark:text-zinc-100'
                  }`}
                >
                  {message.replyTo.senderName}
                </div>
                {message.replyTo.quotedText ? (
                  <div className={`mt-0.5 italic ${subcardMutedText}`}>
                    “{message.replyTo.quotedText}”
                  </div>
                ) : (
                  <div className={`mt-0.5 truncate ${subcardMutedText}`}>
                    {message.replyTo.previewText}
                  </div>
                )}
              </div>
            )}

            {/* View-Once Consumed Gate */}
            {isViewOnceBurned && (
              <div
                className={`mb-2 flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs ${subcardClass}`}
              >
                <Flame className="h-3.5 w-3.5 shrink-0 opacity-70" />
                <span className="italic opacity-85">
                  Opened · 1× View-Once media cleared
                </span>
              </div>
            )}

            {/* Photo / View-Once / Spoiler Attachment */}
            {att?.type === 'image' && att.url && !isViewOnceBurned && (
              isViewOnceLocked ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenLightbox(att.url!, att.title ?? '1× View-Once Photo', message.id);
                  }}
                  className={`mb-2 flex w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition-transform active:scale-[0.99] ${subcardClass}`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="lg-crystal-control flex h-9 w-9 items-center justify-center rounded-full">
                      <Flame className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-semibold">1× View-Once Photo</div>
                      <div className={`text-[10.5px] ${subcardMutedText}`}>
                        Tap to view once before it disappears
                      </div>
                    </div>
                  </div>
                  <Eye className="h-4 w-4 opacity-70" />
                </button>
              ) : (
                <div className="relative mb-2 overflow-hidden rounded-2xl border border-black/10 bg-zinc-900 dark:border-white/15">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (att.isSpoiler && !spoilerRevealed) {
                        setSpoilerRevealed(true);
                        return;
                      }
                      onOpenLightbox(att.url!, att.title);
                    }}
                    aria-label={
                      att.isSpoiler && !spoilerRevealed
                        ? 'Reveal spoiler image'
                        : `View image ${att.title ?? 'attachment'}`
                    }
                    className="group/img relative block w-full text-left focus-visible:outline-2 focus-visible:outline-white/70"
                  >
                    {!imgError ? (
                      <img
                        src={att.url}
                        alt={att.title ?? 'Shared monochrome photograph'}
                        referrerPolicy="no-referrer"
                        onError={() => setImgError(true)}
                        className={`max-h-64 w-full object-cover grayscale contrast-[1.06] transition-all duration-300 ${
                          att.isSpoiler && !spoilerRevealed
                            ? 'scale-105 blur-xl brightness-75'
                            : 'group-hover/img:scale-[1.02]'
                        }`}
                      />
                    ) : (
                      <div className="flex h-44 w-64 items-center justify-center bg-zinc-900 text-xs text-zinc-400">
                        {att.title ?? 'Monochrome photograph'}
                      </div>
                    )}

                    {att.isSpoiler && !spoilerRevealed && (
                      <div className="absolute inset-0 overflow-hidden flex flex-col items-center justify-center gap-1.5 bg-zinc-900/55 text-white backdrop-blur-md">
                        <span aria-hidden="true" className="tg-spoiler-particles-a" />
                        <span aria-hidden="true" className="tg-spoiler-particles-b" />
                        <span aria-hidden="true" className="tg-spoiler-particles-c" />
                        <span aria-hidden="true" className="tg-spoiler-glow" />
                        <span className="relative z-10 rounded-full border border-white/25 bg-black/55 px-3 py-1 text-[11px] font-semibold backdrop-blur-md shadow-sm">
                          Spoiler · Tap to reveal
                        </span>
                      </div>
                    )}

                    {att.quality === 'original' && (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-black/65 px-2 py-0.5 font-mono-tabular text-[10px] font-semibold text-white backdrop-blur-md">
                        RAW 4K
                      </span>
                    )}

                    {(att.title || att.subtitle) && (
                      <div className="bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 py-2.5">
                        {att.title && (
                          <div className="text-xs font-medium text-white">
                            {att.title}
                          </div>
                        )}
                        {att.subtitle && (
                          <div className="text-[11px] text-zinc-300">
                            {att.subtitle}
                          </div>
                        )}
                      </div>
                    )}
                  </button>
                </div>
              )
            )}

            {/* Circular Video Message (Video Note) */}
            {att?.type === 'video-note' && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenVideoModal?.(att);
                }}
                aria-label={`Play circular video note (${formatDuration(att.durationSeconds ?? 12)})`}
                className="group/vid relative mb-2 flex flex-col items-center gap-1.5"
              >
                <div className="relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center overflow-hidden rounded-full border-2 border-white/55 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black shadow-lg">
                  <div className="absolute inset-2 rounded-full border border-white/25" />
                  <div className="lg-crystal-control flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform group-hover/vid:scale-110">
                    <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
                  </div>
                  <span className="font-mono-tabular absolute bottom-3 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white">
                    {formatDuration(att.durationSeconds ?? 12)}
                  </span>
                </div>
              </button>
            )}

            {/* GIF Loop Attachment */}
            {att?.type === 'gif' && (
              <div className="relative mb-2 overflow-hidden rounded-2xl border border-white/25 bg-zinc-950 p-4 text-center text-white">
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono-tabular text-[10px] font-bold">
                  GIF
                </span>
                <div className="mt-2 text-xs font-medium">{att.title ?? 'Optical Loop'}</div>
              </div>
            )}

            {/* Voice Note / Music Track Strip with Draggable Scrubbing & Mini Player Link */}
            {att?.type === 'audio' && !isViewOnceBurned && (
              <div
                className={`flex w-full min-w-[195px] sm:min-w-[220px] max-w-[270px] items-center gap-2 sm:gap-2.5 py-0.5 ${
                  message.text ? 'mb-2' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (att.isViewOnce && onConsumeViewOnce) {
                      onPlayAudio?.(message);
                      window.setTimeout(() => onConsumeViewOnce(message.id), 1800);
                    } else {
                      onPlayAudio?.(message);
                    }
                  }}
                  aria-label={isPlayingAudio ? 'Pause audio' : 'Play audio'}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 ${
                    isOwn
                      ? 'bg-white text-black shadow-sm'
                      : 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                  }`}
                >
                  {isPlayingAudio ? (
                    <Pause className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  {att.isMusicTrack && (
                    <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold">
                      <Music className="h-3 w-3 shrink-0" />
                      <span className="truncate">{att.title ?? 'Audio Track'}</span>
                    </div>
                  )}

                  {/* Draggable + Clickable Interactive Scrub Waveform */}
                  <div
                    ref={waveformBarRef}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      isScrubbingWaveformRef.current = true;
                      scrubWaveformAtClientX(e.clientX);
                    }}
                    onPointerMove={(e) => {
                      if (!isScrubbingWaveformRef.current) return;
                      e.stopPropagation();
                      scrubWaveformAtClientX(e.clientX);
                    }}
                    onPointerUp={() => {
                      isScrubbingWaveformRef.current = false;
                    }}
                    onPointerLeave={() => {
                      isScrubbingWaveformRef.current = false;
                    }}
                    className="flex h-5 cursor-pointer touch-none items-center gap-[2px]"
                    aria-label="Voice note waveform"
                  >
                    {waveformBars.map((amp, i, arr) => {
                      const ratio = audioProgress / Math.max(1, totalAudioDuration);
                      const active = i / arr.length < ratio || (isPlayingAudio && i === 0);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const targetSeconds = ((i + 0.5) / arr.length) * totalAudioDuration;
                            if (isGlobalAudioTarget && onSeekAudio) {
                              onSeekAudio(message.id, targetSeconds);
                            } else {
                              onPlayAudio?.(message, targetSeconds);
                            }
                          }}
                          aria-label={`Seek audio to ${Math.round(((i + 1) / arr.length) * 100)}%`}
                          style={{ height: `${Math.max(24, Math.round(amp * 100))}%` }}
                          className={`w-[2.5px] flex-1 rounded-full transition-colors duration-150 ${
                            active
                              ? isOwn
                                ? 'bg-white'
                                : 'bg-zinc-900 dark:bg-white'
                              : isOwn
                                ? 'bg-white/30 hover:bg-white/50'
                                : 'bg-zinc-900/20 hover:bg-zinc-900/40 dark:bg-white/25 dark:hover:bg-white/45'
                          }`}
                        />
                      );
                    })}
                  </div>

                  {/* Duration + Mode + Playback Speed */}
                  <div
                    className={`mt-1 flex items-center justify-between gap-2 text-[10.5px] leading-none ${subcardMutedText}`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="font-mono-tabular">
                        {isPlayingAudio || audioProgress > 0
                          ? `${formatDuration(audioProgress)} / ${formatDuration(totalAudioDuration)}`
                          : formatDuration(totalAudioDuration)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">
                        {att.isViewOnce
                          ? '1× View-Once'
                          : att.isMusicTrack
                            ? att.artist ?? 'Music'
                            : 'Voice'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCycleAudioSpeed?.();
                      }}
                      aria-label={`Playback speed ${playbackSpeed}x`}
                      className={`rounded-full px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold transition-colors ${
                        isOwn
                          ? 'bg-white/18 text-white hover:bg-white/28'
                          : 'bg-black/8 text-zinc-800 hover:bg-black/14 dark:bg-white/14 dark:text-zinc-100 dark:hover:bg-white/22'
                      }`}
                    >
                      {playbackSpeed}×
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Interactive Monochrome Poll (Quiz Mode / Multi-Choice / Open Voting) */}
            {poll && (
              <div className="w-full min-w-[210px] sm:min-w-[245px] max-w-[310px] space-y-2 py-0.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-display text-[13.5px] font-semibold leading-snug">
                    {poll.question}
                  </div>
                  <BarChart3 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${subcardMutedText}`} />
                </div>

                <div className="space-y-1.5">
                  {poll.options.map((opt) => {
                    const hasVoted = opt.voterIds.includes(currentUserId);
                    const pct =
                      totalPollVotes > 0
                        ? Math.round((opt.voterIds.length / totalPollVotes) * 100)
                        : 0;
                    const isQuiz = Boolean(poll.correctOptionId);
                    const isCorrect = isQuiz && opt.id === poll.correctOptionId;
                    const isWrongChoice = isQuiz && userHasVotedPoll && hasVoted && !isCorrect;

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onVotePoll?.(message.id, opt.id);
                        }}
                        className={`relative flex w-full flex-col gap-1 overflow-hidden rounded-xl border px-3 py-2 text-left text-xs transition-all active:scale-[0.99] ${
                          hasVoted
                            ? isOwn
                              ? 'border-white/55 bg-white/18 text-white'
                              : 'border-zinc-900/45 bg-zinc-900/10 text-zinc-950 dark:border-white/45 dark:bg-white/15 dark:text-white'
                            : isOwn
                              ? 'border-white/18 bg-white/[0.06] text-zinc-100 hover:bg-white/12'
                              : 'border-black/12 bg-white/35 text-zinc-800 hover:bg-white/55 dark:border-white/12 dark:bg-black/25 dark:text-zinc-200 dark:hover:bg-white/[0.08]'
                        }`}
                      >
                        {totalPollVotes > 0 && (
                          <span
                            aria-hidden="true"
                            style={{ width: `${pct}%` }}
                            className={`pointer-events-none absolute inset-y-0 left-0 transition-all duration-300 ${
                              isOwn
                                ? 'bg-white/14'
                                : 'bg-zinc-900/10 dark:bg-white/14'
                            }`}
                          />
                        )}
                        <div className="relative z-10 flex w-full items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-medium">
                            {isQuiz && userHasVotedPoll && isCorrect ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 stroke-[2.2]" />
                            ) : isWrongChoice ? (
                              <X className="h-3.5 w-3.5 shrink-0 stroke-[2.2]" />
                            ) : hasVoted ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 stroke-[2]" />
                            ) : (
                              <Circle className="h-3.5 w-3.5 shrink-0 opacity-50 stroke-[1.6]" />
                            )}
                            <span>{opt.text}</span>
                          </span>
                          {totalPollVotes > 0 && (
                            <span className="font-mono-tabular shrink-0 text-[11px] font-semibold">
                              {pct}%
                            </span>
                          )}
                        </div>
                        {poll.isAnonymous === false && opt.voterIds.length > 0 && (
                          <div className={`relative z-10 text-[10px] ${subcardMutedText}`}>
                            Voters: {opt.voterIds.map((v) => (v === 'me' ? 'You' : v.replace('u-', '@'))).join(', ')}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {poll.correctOptionId && userHasVotedPoll && poll.explanation && (
                  <div className={`rounded-xl border px-2.5 py-2 text-[11px] ${subcardClass}`}>
                    <span className="font-semibold">Explanation: </span>
                    {poll.explanation}
                  </div>
                )}

                <div className={`text-[10.5px] ${subcardMutedText}`}>
                  {totalPollVotes === 0 ? 'Tap an option to vote' : `${totalPollVotes} ${totalPollVotes === 1 ? 'vote' : 'votes'}`}
                  {' · '}
                  {poll.correctOptionId
                    ? 'Quiz Mode'
                    : poll.isMultipleChoice
                      ? 'Multiple Choice'
                      : poll.isAnonymous === false
                        ? 'Open Poll'
                        : 'Anonymous Poll'}
                </div>
              </div>
            )}

            {/* Location Attachment */}
            {att?.type === 'location' && (
              <div
                className={`mb-2 flex items-start gap-3 rounded-2xl border p-3 ${subcardClass}`}
              >
                <div className="lg-crystal-control flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <MapPin className="h-4 w-4 stroke-[1.7]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold">{att.title}</div>
                  {att.subtitle && (
                    <div className={`mt-0.5 text-[11px] ${subcardMutedText}`}>
                      {att.subtitle}
                    </div>
                  )}
                  {att.coordinates && (
                    <div className={`font-mono-tabular mt-1 text-[10.5px] ${subcardMutedText}`}>
                      {att.coordinates}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Contact Card Attachment */}
            {att?.type === 'contact' && (
              <div
                className={`mb-2 flex items-center gap-3 rounded-2xl border p-3 ${subcardClass}`}
              >
                <div className="lg-crystal-control flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-900 dark:text-white">
                  <UserCheck className="h-4 w-4 stroke-[1.7]" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold">{att.title}</div>
                  {att.subtitle && (
                    <div className={`text-[11px] ${subcardMutedText}`}>
                      {att.subtitle}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Document / Code / Markdown Card (Opens In-App Viewer) */}
            {att?.type === 'file' && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDocument?.(att);
                }}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-2.5 transition-opacity hover:opacity-90 ${
                  message.text ? 'mb-2' : ''
                } ${subcardClass}`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="lg-crystal-control flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                    <FileText className="h-4 w-4 stroke-[1.7]" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold">
                      {att.title ?? 'Studio Document'}
                    </div>
                    <div className={`font-mono-tabular text-[10.5px] ${subcardMutedText}`}>
                      {[att.fileExtension, att.fileSizeLabel ?? att.subtitle, 'Tap to inspect']
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </div>
                </div>
                {att.url ? (
                  <a
                    href={att.url}
                    download={att.title ?? 'document'}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Download ${att.title ?? 'document'}`}
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-800 hover:text-zinc-950 dark:text-zinc-100"
                  >
                    <Download className="h-3.5 w-3.5 stroke-[1.8]" />
                  </a>
                ) : (
                  <span className={`font-mono-tabular shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${subcardMutedText}`}>
                    {att.fileExtension ?? 'VIEW'}
                  </span>
                )}
              </div>
            )}

            {/* Rich Text / Code Syntax Highlight / Spoiler / Quote Copy */}
            {message.text && (
              <div data-rich-text="true">
                <RichMessageText
                  text={message.text}
                  isOwn={isOwn}
                  searchHighlight={searchHighlight}
                />
              </div>
            )}

            {/* Channel Post Views, Reach Stats & Comments Footer */}
            {isChannelPost && (
              <div
                className={`mt-2 flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-[11px] ${
                  isOwn ? 'border-white/15' : 'border-black/10 dark:border-white/12'
                }`}
              >
                <div className={`flex items-center gap-3 ${subcardMutedText}`}>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Eye className="h-3 w-3" />
                    {message.viewsCount ?? 860}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenChannelStats?.(message);
                    }}
                    className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
                  >
                    <TrendingUp className="h-3 w-3" />
                    <span>Stats</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenChannelComments?.(message);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-colors ${
                    isOwn
                      ? 'bg-white/15 text-white hover:bg-white/25'
                      : 'bg-black/8 text-zinc-900 hover:bg-black/15 dark:bg-white/14 dark:text-white'
                  }`}
                >
                  <MessageSquare className="h-3 w-3" />
                  <span>Comments ({message.comments?.length ?? 0})</span>
                </button>
              </div>
            )}

            {/* Reactions Attached on Bubble Corner */}
            {message.reactions.length > 0 && (
              <div
                className={`mt-1.5 flex flex-wrap gap-1 ${
                  isOwn ? 'justify-end' : 'justify-start'
                }`}
              >
                {message.reactions.map((r) => {
                  const reactedByMe = r.userIds.includes(currentUserId);
                  return (
                    <motion.button
                      key={r.symbol}
                      type="button"
                      whileHover={{ y: -1, scale: 1.05 }}
                      whileTap={{ scale: 0.85 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 28 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleReaction(message.id, r.symbol);
                      }}
                      aria-label={`Toggle reaction ${r.symbol}`}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
                        reactedByMe
                          ? isOwn
                            ? 'border-white/40 bg-white/25 text-white shadow-sm'
                            : 'border-zinc-900 bg-zinc-900 text-white shadow-sm dark:border-white/35 dark:bg-white/20 dark:text-white'
                          : isOwn
                            ? 'border-white/18 bg-black/35 text-zinc-200 hover:bg-white/15'
                            : 'border-black/12 bg-black/[0.05] text-zinc-800 hover:bg-black/10 dark:border-white/14 dark:bg-black/40 dark:text-zinc-300 dark:hover:bg-white/10'
                      }`}
                    >
                      <span>{r.symbol}</span>
                      {r.userIds.length > 1 && (
                        <span className="tabular-nums text-[10px]">{r.userIds.length}</span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Timestamp, Offline Queued, Auto-Delete, Silent, Pinned, Edited & Read Receipt Footer */}
      {(showTimestampRow ||
        message.isEdited ||
        message.isPinned ||
        message.isSilent ||
        message.expiresAt ||
        message.status === 'queued') && (
        <div
          className={`mt-1.5 flex items-center gap-1.5 ${
            isOwn ? 'justify-end' : 'justify-start'
          } ${isSelectionMode ? 'pl-10' : ''}`}
        >
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/58 px-2.5 py-0.5 text-[11px] text-zinc-700 shadow-[0_2px_8px_rgba(15,23,42,0.06)] backdrop-blur-md dark:border-white/10 dark:bg-black/42 dark:text-zinc-300 dark:shadow-none">
            {message.expiresAt && (
              <span title="Disappearing message active" className="inline-flex items-center gap-0.5 text-zinc-600 dark:text-zinc-400">
                <Timer className="h-2.5 w-2.5 stroke-[1.8]" />
              </span>
            )}
            {message.isSilent && (
              <span title="Sent silently" className="inline-flex items-center text-zinc-600 dark:text-zinc-400">
                <BellOff className="h-2.5 w-2.5 stroke-[1.8]" />
              </span>
            )}
            {message.isPinned && (
              <span className="inline-flex items-center gap-0.5 text-zinc-700 dark:text-zinc-400">
                <Pin className="h-2.5 w-2.5 stroke-[1.8]" />
              </span>
            )}
            {message.isEdited && (
              <span className="text-[10.5px] italic text-zinc-600 dark:text-zinc-400">
                edited
              </span>
            )}
            {showTimestampRow && (
              <>
                <span className="font-mono-tabular">
                  {formatMessageTime(message.timestamp)}
                </span>
                {isOwn && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-400">
                      {message.status === 'queued' ? (
                        <>
                          <Clock className="h-3 w-3 text-zinc-600 dark:text-zinc-300 stroke-[1.8]" />
                          <span>Queued</span>
                        </>
                      ) : message.status === 'read' ? (
                        <>
                          <CheckCheck className="h-3 w-3 text-zinc-900 dark:text-zinc-200 stroke-[1.8]" />
                          <span>Read</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-3 w-3 text-zinc-500 dark:text-zinc-400 stroke-[1.8]" />
                          <span>Delivered</span>
                        </>
                      )}
                    </span>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
