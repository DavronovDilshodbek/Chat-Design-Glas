import { useEffect, useState } from 'react';
import {
  Check,
  Forward,
  Headphones,
  Mic,
  MicOff,
  MonitorUp,
  Moon,
  Phone,
  PhoneIncoming,
  PhoneOff,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  CallEventInfo,
  Conversation,
  DensityMode,
  ThemeMode,
  UserProfile,
} from '../types/messenger';
import { formatDuration } from '../utils/messengerLogic';
import { Avatar } from './Avatar';

interface NewMessageModalProps {
  contacts: UserProfile[];
  onClose: () => void;
  onSelectContact: (profile: UserProfile) => void;
}

export function NewMessageModal({
  contacts,
  onClose,
  onSelectContact,
}: NewMessageModalProps) {
  const [query, setQuery] = useState('');
  const filtered = contacts.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.role.toLowerCase().includes(q) ||
      c.handle.toLowerCase().includes(q)
    );
  });

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="New conversation"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-2 sm:p-4 backdrop-blur-md dark:bg-black/70"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover max-h-[88dvh] w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold tracking-[-0.015em] text-zinc-900 dark:text-white">
            New Message
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new message dialog"
            className="lg-crystal-control flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter people by name or discipline..."
            aria-label="Filter people"
            autoFocus
            className="h-11 w-full rounded-2xl border border-black/12 bg-white/75 pl-10 pr-4 text-[16px] sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900/30 focus:outline-none dark:border-white/14 dark:bg-black/40 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-white/30"
          />
        </div>

        <div className="lg-scroll mt-4 max-h-72 space-y-1 overflow-y-auto pr-1">
          {filtered.map((contact) => (
            <button
              key={contact.id}
              type="button"
              onClick={() => onSelectContact(contact)}
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <Avatar
                name={contact.name}
                initials={contact.initials}
                size="sm"
                presence={contact.presence}
              />
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-sm font-medium text-zinc-900 dark:text-white">
                  {contact.name}
                </div>
                <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {contact.role} · {contact.location}
                </div>
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="py-8 text-center text-xs text-zinc-500">
              No matching contacts in directory.
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

interface LightboxModalProps {
  url: string;
  title?: string;
  onClose: () => void;
}

export function LightboxModal({ url, title, onClose }: LightboxModalProps) {
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={title ?? 'Image preview'}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-2xl dark:bg-black/88"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover relative max-w-3xl overflow-hidden rounded-[28px] p-2"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close image preview"
          className="lg-crystal-control absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full text-zinc-900 dark:text-white"
        >
          <X className="h-4 w-4" />
        </button>
        <img
          src={url}
          alt={title ?? 'Monochrome image'}
          referrerPolicy="no-referrer"
          className="max-h-[78vh] w-full rounded-[22px] object-contain grayscale"
        />
        {title && (
          <div className="px-4 py-3 text-center font-display text-sm font-medium text-zinc-900 dark:text-zinc-200">
            {title}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

interface GlassCallModalProps {
  participant: UserProfile;
  mode: 'audio' | 'video';
  direction?: 'outgoing' | 'incoming';
  onEndCall: (callEvent: CallEventInfo) => void;
}

export function GlassCallModal({
  participant,
  mode,
  direction = 'outgoing',
  onEndCall,
}: GlassCallModalProps) {
  const [phase, setPhase] = useState<'ringing' | 'connected'>('ringing');
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [cameraOn, setCameraOn] = useState(mode === 'video');
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRecordingStream, setIsRecordingStream] = useState(false);
  const [isSpatialAudio, setIsSpatialAudio] = useState(true);
  const [isNoiseCancel, setIsNoiseCancel] = useState(true);

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      setIsScreenSharing(false);
      return;
    }
    try {
      if (navigator.mediaDevices?.getDisplayMedia) {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
      }
    } catch {
      // Headless/denied environments use optical workspace crystal preview fallback
    }
    setIsScreenSharing(true);
  };

  // Outgoing calls connect automatically after brief optical ring; incoming waits for Accept/Decline
  useEffect(() => {
    if (direction === 'outgoing' && phase === 'ringing') {
      const connectTimer = window.setTimeout(() => {
        setPhase('connected');
      }, 1500);
      return () => window.clearTimeout(connectTimer);
    }
  }, [direction, phase]);

  useEffect(() => {
    if (phase !== 'connected') return;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const finishCall = (forcedStatus?: CallEventInfo['status']) => {
    if (forcedStatus) {
      onEndCall({
        mode,
        direction,
        durationSeconds: 0,
        status: forcedStatus,
      });
      return;
    }
    const connectedSeconds = phase === 'connected' ? Math.max(1, elapsed) : 0;
    onEndCall({
      mode,
      direction,
      durationSeconds: connectedSeconds,
      status:
        connectedSeconds > 0
          ? 'completed'
          : direction === 'incoming'
            ? 'declined'
            : 'cancelled',
    });
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${direction === 'incoming' ? 'Incoming' : 'Outgoing'} ${mode === 'video' ? 'video' : 'audio'} call with ${participant.name}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-4 backdrop-blur-2xl dark:bg-black/80"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 16 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        className="lg-popover relative flex w-full max-w-sm flex-col items-center overflow-hidden rounded-[32px] sm:rounded-[36px] px-5 py-7 sm:px-8 sm:py-10 text-center"
      >
        {/* Monochrome Acoustic Ring Waves */}
        <div className="relative flex items-center justify-center">
          {phase === 'ringing' && (
            <>
              <span
                aria-hidden="true"
                className="absolute h-28 w-28 animate-ping rounded-full border border-zinc-900/20 dark:border-white/25"
              />
              <span
                aria-hidden="true"
                className="absolute h-36 w-36 animate-pulse rounded-full border border-zinc-900/10 dark:border-white/15"
              />
            </>
          )}
          <Avatar
            name={participant.name}
            initials={participant.initials}
            size="xl"
            presence={participant.presence}
            showPresence={false}
          />
        </div>

        <h3 className="mt-5 font-display text-xl font-semibold tracking-[-0.02em] text-zinc-900 dark:text-white">
          {participant.name}
        </h3>
        <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          {direction === 'incoming' && phase === 'ringing' ? (
            <>
              <PhoneIncoming className="h-3.5 w-3.5" />
              <span>
                {mode === 'video' ? 'Incoming Optical Video' : 'Incoming Crystal Audio'}
              </span>
            </>
          ) : (
            <span>
              {mode === 'video' ? 'Encrypted Optical Video' : 'Crystal Audio'}
              {phase === 'connected' && mode === 'video' && !cameraOn ? ' · Camera Off' : ''}
            </span>
          )}
        </p>

        <div className="font-mono-tabular mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-200">
          {phase === 'ringing'
            ? direction === 'incoming'
              ? 'Ringing...'
              : 'Calling...'
            : formatDuration(elapsed)}
        </div>

        {direction === 'incoming' && phase === 'ringing' ? (
          <div className="mt-8 flex items-center gap-6">
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => finishCall('declined')}
                aria-label="Decline call"
                className="lg-crystal-control flex h-14 w-14 items-center justify-center rounded-full text-zinc-900 transition-transform active:scale-95 dark:text-white"
              >
                <PhoneOff className="h-5 w-5 stroke-[2]" />
              </button>
              <span className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                Decline
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPhase('connected')}
                aria-label="Accept call"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white shadow-lg transition-transform active:scale-95 dark:bg-white dark:text-black dark:shadow-[0_0_28px_rgba(255,255,255,0.35)]"
              >
                {mode === 'video' ? (
                  <Video className="h-5 w-5 stroke-[2]" />
                ) : (
                  <Phone className="h-5 w-5 stroke-[2]" />
                )}
              </button>
              <span className="text-[11px] font-semibold text-zinc-900 dark:text-white">
                Accept
              </span>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-col items-center gap-4">
            {/* Screen Share / Livestream Preview Banner */}
            {phase === 'connected' && (isScreenSharing || isRecordingStream) && (
              <div className="w-full rounded-2xl border border-black/10 bg-black/[0.06] px-3 py-2 text-[11px] text-zinc-800 dark:border-white/15 dark:bg-white/[0.08] dark:text-zinc-200">
                <div className="flex items-center justify-between font-medium">
                  <span>
                    {isScreenSharing ? 'Screen Share Active · 60fps' : 'Live Broadcast Active'}
                  </span>
                  {isRecordingStream && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2 py-0.5 font-mono-tabular text-[10px] font-bold text-white dark:bg-white dark:text-black">
                      <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                      REC
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Primary Call Controls */}
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${
                  muted
                    ? 'lg-crystal-control-active'
                    : 'lg-crystal-control text-zinc-800 dark:text-white'
                }`}
              >
                {muted ? <MicOff className="h-4.5 w-4.5" /> : <Mic className="h-4.5 w-4.5" />}
              </button>

              {mode === 'video' && (
                <button
                  type="button"
                  onClick={() => setCameraOn((c) => !c)}
                  aria-label={cameraOn ? 'Turn off camera' : 'Turn on camera'}
                  className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${
                    !cameraOn
                      ? 'lg-crystal-control-active'
                      : 'lg-crystal-control text-zinc-800 dark:text-white'
                  }`}
                >
                  {cameraOn ? (
                    <Video className="h-4.5 w-4.5" />
                  ) : (
                    <VideoOff className="h-4.5 w-4.5" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => finishCall()}
                aria-label="End call"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-900 text-white shadow-lg transition-transform active:scale-95 dark:bg-white dark:text-black dark:shadow-[0_0_28px_rgba(255,255,255,0.3)]"
              >
                <PhoneOff className="h-5 w-5 stroke-[2]" />
              </button>

              <button
                type="button"
                onClick={() => setSpeaker((s) => !s)}
                aria-label={speaker ? 'Disable speaker' : 'Enable speaker'}
                className={`lg-crystal-control flex h-12 w-12 items-center justify-center rounded-full transition-all ${
                  speaker
                    ? 'text-zinc-800 dark:text-white'
                    : 'text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {speaker ? (
                  <Volume2 className="h-4.5 w-4.5" />
                ) : (
                  <VolumeX className="h-4.5 w-4.5" />
                )}
              </button>
            </div>

            {/* Pro Call Stage Pills: Screen Share, REC/Stream, Spatial Audio, AI Noise Cancel */}
            <div className="grid w-full grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => void toggleScreenShare()}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-medium transition-all ${
                  isScreenSharing
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                    : 'lg-crystal-control border-transparent text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <MonitorUp className="h-3.5 w-3.5" />
                <span>{isScreenSharing ? 'Stop Share' : 'Share Screen'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsRecordingStream((r) => !r)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-medium transition-all ${
                  isRecordingStream
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                    : 'lg-crystal-control border-transparent text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
                <span>{isRecordingStream ? 'Stop REC' : 'REC / Stream'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSpatialAudio((s) => !s)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-medium transition-all ${
                  isSpatialAudio
                    ? 'border-zinc-900/25 bg-black/8 text-zinc-950 dark:border-white/30 dark:bg-white/15 dark:text-white'
                    : 'lg-crystal-control border-transparent text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                <span>Spatial {isSpatialAudio ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsNoiseCancel((n) => !n)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-medium transition-all ${
                  isNoiseCancel
                    ? 'border-zinc-900/25 bg-black/8 text-zinc-950 dark:border-white/30 dark:bg-white/15 dark:text-white'
                    : 'lg-crystal-control border-transparent text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Noise {isNoiseCancel ? 'On' : 'Off'}</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

interface DeleteConfirmModalProps {
  mode: 'delete-messages' | 'clear-chat' | 'delete-chat';
  targetName: string;
  count?: number;
  onConfirm: (scope: 'me' | 'everyone') => void;
  onClose: () => void;
}

export function DeleteConfirmModal({
  mode,
  targetName,
  count = 1,
  onConfirm,
  onClose,
}: DeleteConfirmModalProps) {
  const title =
    mode === 'delete-chat'
      ? `Delete chat with ${targetName}?`
      : mode === 'clear-chat'
        ? `Clear history with ${targetName}?`
        : count > 1
          ? `Delete ${count} selected messages?`
          : 'Delete this message?';

  const subtitle =
    mode === 'delete-chat'
      ? 'Choose whether to remove this conversation only from your device or for both participants.'
      : mode === 'clear-chat'
        ? 'Choose whether to clear the chat history only for yourself or erase it for both sides.'
        : 'Choose whether to delete only on your screen or unsend for both sides.';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-2 sm:p-4 backdrop-blur-md dark:bg-black/75"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 10 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover w-full max-w-sm rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="lg-crystal-control flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-zinc-900 dark:text-white">
              <Trash2 className="h-4 w-4 stroke-[1.8]" />
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-white">
                {title}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-black/10 dark:text-zinc-400 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-5 space-y-2">
          <button
            type="button"
            onClick={() => onConfirm('everyone')}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-2.5 text-xs font-semibold text-white transition-transform active:scale-[0.98] dark:bg-white dark:text-black"
          >
            <Users className="h-3.5 w-3.5 stroke-[1.8]" />
            <span>
              {mode === 'clear-chat'
                ? 'Clear for everyone (both sides)'
                : mode === 'delete-chat'
                  ? 'Delete for everyone (both sides)'
                  : 'Delete for everyone (both sides)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onConfirm('me')}
            className="lg-crystal-control flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium text-zinc-800 transition-transform active:scale-[0.98] dark:text-zinc-200"
          >
            <span>
              {mode === 'clear-chat' ? 'Clear for me only' : 'Delete for me only'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex w-full items-center justify-center rounded-2xl py-2 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

interface ForwardModalProps {
  conversations: Conversation[];
  count: number;
  onSelectTarget: (
    targetConvId: string,
    options?: { hideAuthor?: boolean; hideCaption?: boolean }
  ) => void;
  onClose: () => void;
}

export function ForwardModal({
  conversations,
  count,
  onSelectTarget,
  onClose,
}: ForwardModalProps) {
  const [query, setQuery] = useState('');
  const [hideAuthor, setHideAuthor] = useState(false);
  const [hideCaption, setHideCaption] = useState(false);

  const filtered = conversations.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.participant.name.toLowerCase().includes(q) ||
      c.participant.role.toLowerCase().includes(q)
    );
  });

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Forward messages"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-2 sm:p-4 backdrop-blur-md dark:bg-black/75"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover max-h-[88dvh] w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Forward className="h-4 w-4 text-zinc-800 dark:text-white" />
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Forward {count > 1 ? `${count} messages` : 'message'} to...
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close forward modal"
            className="lg-crystal-control flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setHideAuthor((h) => !h)}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all ${
              hideAuthor
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                : 'border-black/10 bg-white/60 text-zinc-700 dark:border-white/15 dark:bg-white/[0.06] dark:text-zinc-300'
            }`}
          >
            Hide sender name
          </button>
          <button
            type="button"
            onClick={() => setHideCaption((h) => !h)}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all ${
              hideCaption
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                : 'border-black/10 bg-white/60 text-zinc-700 dark:border-white/15 dark:bg-white/[0.06] dark:text-zinc-300'
            }`}
          >
            Hide media caption
          </button>
        </div>

        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Choose a thread or Saved Messages..."
            aria-label="Filter forward destinations"
            autoFocus
            className="h-10 w-full rounded-2xl border border-black/12 bg-white/75 pl-10 pr-4 text-[16px] sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/14 dark:bg-black/40 dark:text-white dark:placeholder:text-zinc-500"
          />
        </div>

        <div className="lg-scroll mt-3 max-h-64 space-y-1 overflow-y-auto pr-1">
          {filtered.map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => onSelectTarget(conv.id, { hideAuthor, hideCaption })}
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <Avatar
                name={conv.participant.name}
                initials={conv.participant.initials}
                size="sm"
                presence={conv.participant.presence}
              />
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-sm font-medium text-zinc-900 dark:text-white">
                  {conv.participant.name}
                </div>
                <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {conv.participant.role}
                </div>
              </div>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

interface MyProfileSettingsModalProps {
  currentUser: UserProfile;
  themeMode: ThemeMode;
  backdropBlur: number;
  doubleTapReaction: string;
  densityMode: DensityMode;
  isOffline: boolean;
  onUpdateProfile: (next: UserProfile) => void;
  onSelectTheme: (theme: ThemeMode) => void;
  onChangeBackdropBlur: (blurPercent: number) => void;
  onChangeDoubleTapReaction: (symbol: string) => void;
  onChangeDensityMode: (mode: DensityMode) => void;
  onToggleOffline: () => void;
  onResetDemo: () => void;
  onClose: () => void;
}

export function MyProfileSettingsModal({
  currentUser,
  themeMode,
  backdropBlur,
  doubleTapReaction,
  densityMode,
  isOffline,
  onUpdateProfile,
  onSelectTheme,
  onChangeBackdropBlur,
  onChangeDoubleTapReaction,
  onChangeDensityMode,
  onToggleOffline,
  onResetDemo,
  onClose,
}: MyProfileSettingsModalProps) {
  const [name, setName] = useState(currentUser.name);
  const [role, setRole] = useState(currentUser.role);
  const [bio, setBio] = useState(currentUser.bio);
  const [location, setLocation] = useState(currentUser.location);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim() || currentUser.name;
    const parts = trimmedName.split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
        : trimmedName.slice(0, 2).toUpperCase();

    onUpdateProfile({
      ...currentUser,
      name: trimmedName,
      initials,
      role: role.trim() || currentUser.role,
      bio: bio.trim() || currentUser.bio,
      location: location.trim() || currentUser.location,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
  };

  const blurToneLabel =
    backdropBlur <= 12
      ? 'Crystal Sharp'
      : backdropBlur <= 60
        ? 'Balanced Optical Blur'
        : 'Deep Frosted Refraction';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Profile and Liquid Glass settings"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-2 sm:p-4 backdrop-blur-md dark:bg-black/75"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover lg-scroll max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold tracking-[-0.015em] text-zinc-900 dark:text-white">
            Profile & Liquid Glass
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="lg-crystal-control flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Editable My Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="mt-4 rounded-2xl border border-black/10 bg-black/[0.03] p-3.5 dark:border-white/10 dark:bg-white/[0.04]"
        >
          <div className="flex items-center gap-3">
            <Avatar
              name={name || currentUser.name}
              initials={currentUser.initials}
              size="md"
              presence={currentUser.presence}
            />
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-label="Display name"
                className="w-full bg-transparent font-display text-[16px] sm:text-sm font-semibold text-zinc-900 focus:outline-none dark:text-white"
              />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                aria-label="Role"
                className="w-full bg-transparent text-[15px] sm:text-xs text-zinc-500 focus:outline-none dark:text-zinc-400"
              />
            </div>
          </div>

          <div className="mt-3 space-y-2">
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              aria-label="Location"
              className="h-10 sm:h-9 w-full rounded-xl border border-black/10 bg-white/70 px-3 text-[16px] sm:text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/10 dark:bg-black/35 dark:text-zinc-100"
            />
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Bio"
              aria-label="Bio"
              className="h-10 sm:h-9 w-full rounded-xl border border-black/10 bg-white/70 px-3 text-[16px] sm:text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/10 dark:bg-black/35 dark:text-zinc-100"
            />
          </div>

          <div className="mt-2.5 flex justify-end">
            <button
              type="submit"
              className="lg-crystal-control inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-zinc-900 dark:text-white"
            >
              {savedNotice ? (
                <>
                  <Check className="h-3 w-3" />
                  <span>Profile Saved</span>
                </>
              ) : (
                <span>Save Profile</span>
              )}
            </button>
          </div>
        </form>

        {/* Dual Light / Dark Mode Switch */}
        <div className="mt-5">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Glass Polarity
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSelectTheme('dark')}
              className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-semibold transition-all ${
                themeMode === 'dark'
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white/35 dark:bg-white/[0.16] dark:text-white'
                  : 'border-black/10 bg-white/60 text-zinc-600 hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>Obsidian Dark</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTheme('light')}
              className={`flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-semibold transition-all ${
                themeMode === 'light'
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white/35 dark:bg-white/[0.16] dark:text-white'
                  : 'border-black/10 bg-white/60 text-zinc-600 hover:text-zinc-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-400'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Crystal Light</span>
            </button>
          </div>
        </div>

        {/* Refraction Environment Slider */}
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="refraction-blur-slider"
              className="text-xs font-medium text-zinc-600 dark:text-zinc-300"
            >
              Refraction Environment
            </label>
            <div className="flex items-center gap-2">
              {backdropBlur !== 45 && (
                <button
                  type="button"
                  onClick={() => onChangeBackdropBlur(45)}
                  className="rounded-full border border-black/10 bg-white/60 px-2 py-0.5 text-[10.5px] font-medium text-zinc-700 transition-colors hover:bg-white dark:border-white/15 dark:bg-white/[0.08] dark:text-zinc-300 dark:hover:bg-white/[0.15]"
                >
                  Reset 45%
                </button>
              )}
              <span className="font-mono-tabular rounded-full border border-black/10 bg-white/75 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-900 dark:border-white/15 dark:bg-white/[0.12] dark:text-white">
                {backdropBlur}%
              </span>
            </div>
          </div>

          <div className="mt-2.5 rounded-2xl border border-black/10 bg-black/[0.03] px-3.5 py-3.5 dark:border-white/12 dark:bg-white/[0.04]">
            <input
              id="refraction-blur-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={backdropBlur}
              onChange={(e) => onChangeBackdropBlur(Number(e.target.value))}
              aria-label="Refraction Environment blur intensity"
              style={{
                background:
                  themeMode === 'dark'
                    ? `linear-gradient(to right, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.85) ${backdropBlur}%, rgba(255,255,255,0.14) ${backdropBlur}%, rgba(255,255,255,0.14) 100%)`
                    : `linear-gradient(to right, rgba(24,24,27,0.82) 0%, rgba(24,24,27,0.82) ${backdropBlur}%, rgba(15,23,42,0.14) ${backdropBlur}%, rgba(15,23,42,0.14) 100%)`,
              }}
              className="lg-range-slider w-full"
            />
            <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
              <span>Clear</span>
              <span className="font-medium text-zinc-700 dark:text-zinc-200">
                {blurToneLabel}
              </span>
              <span>Frosted</span>
            </div>
          </div>
        </div>

        {/* Double-Tap Reaction, Chat Density & Offline Queue Simulator */}
        <div className="mt-5 space-y-4">
          <div>
            <div className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
              Double-Tap Quick Reaction
            </div>
            <div className="mt-2 flex items-center gap-2">
              {['♡', '🔥', '👍', '⚡', '✦'].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onChangeDoubleTapReaction(emoji)}
                  aria-label={`Set double-tap reaction to ${emoji}`}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm transition-all ${
                    doubleTapReaction === emoji
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                      : 'border-black/10 bg-white/60 text-zinc-800 dark:border-white/12 dark:bg-white/[0.05] dark:text-zinc-200'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                List Density
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-2xl border border-black/10 bg-black/[0.03] p-1 dark:border-white/10 dark:bg-white/[0.04]">
                {(['spacious', 'compact'] as DensityMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeDensityMode(mode)}
                    className={`rounded-xl py-1.5 text-[11px] font-semibold capitalize ${
                      densityMode === mode
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                        : 'text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                Network Queue
              </div>
              <button
                type="button"
                onClick={onToggleOffline}
                className={`mt-1.5 flex h-[38px] w-full items-center justify-center gap-1.5 rounded-2xl border text-[11px] font-semibold transition-all ${
                  isOffline
                    ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                    : 'lg-crystal-control border-transparent text-zinc-700 dark:text-zinc-200'
                }`}
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span>{isOffline ? 'Offline (Queued)' : 'Online (Live)'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 border-t border-black/10 pt-4 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              onResetDemo();
              onClose();
            }}
            className="lg-crystal-control flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium text-zinc-800 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore default studio conversations</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
