import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  AudioLines,
  BarChart3,
  BellOff,
  Bold,
  CalendarClock,
  Camera,
  Check,
  Clock,
  Code2,
  Copy,
  EyeOff,
  FileText,
  Film,
  Flame,
  Image as ImageIcon,
  Italic,
  Link2,
  MapPin,
  Mic,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  Quote,
  Scissors,
  ShieldOff,
  Square,
  Strikethrough,
  Terminal,
  Type,
  Underline,
  UserCheck,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type {
  Message,
  MessageAttachment,
  ReplyReference,
  ScheduledMessage,
  UploadQueueItem,
} from '../types/messenger';
import { ARCH_ATTACHMENT_IMAGE } from '../data/seedData';
import { formatDuration } from '../utils/messengerLogic';

interface MessageComposerProps {
  conversationId?: string;
  isThreadVisible?: boolean;
  draft: string;
  replyTo: ReplyReference | null;
  editingMessage: Message | null;
  recipientName: string;
  isBlocked?: boolean;
  isOffline?: boolean;
  slowModeRemainingSeconds?: number;
  scheduledMessages?: ScheduledMessage[];
  uploadQueue?: UploadQueueItem[];
  onDraftChange: (text: string) => void;
  onCancelReply: () => void;
  onCancelEdit: () => void;
  onSaveEdit: (messageId: string, newText: string) => void;
  onSendMessage: (payload: {
    text: string;
    attachment?: MessageAttachment;
    isSilent?: boolean;
  }) => void;
  onOpenSchedulePicker?: (payload: {
    text: string;
    attachment?: MessageAttachment;
    onScheduledClear?: () => void;
  }) => void;
  onOpenScheduledWindow?: () => void;
  onOpenPhotoEditor?: (url: string, name: string) => void;
  onEnqueueFiles?: (files: File[]) => void;
  onCancelUpload?: (uploadId: string) => void;
  onTogglePauseUpload?: (uploadId: string) => void;
  onRecordingActivityChange?: (activity: 'recording' | null) => void;
  onUnblock?: () => void;
}

const LIVE_WAVEFORM_SEEDS = [
  0.35, 0.72, 0.48, 0.9, 0.6, 0.42, 0.85, 0.55, 0.75, 0.38, 0.68, 0.88, 0.5,
  0.78,
];

export function MessageComposer({
  conversationId,
  isThreadVisible = true,
  draft,
  replyTo,
  editingMessage,
  recipientName,
  isBlocked = false,
  isOffline = false,
  slowModeRemainingSeconds = 0,
  scheduledMessages = [],
  uploadQueue = [],
  onDraftChange,
  onCancelReply,
  onCancelEdit,
  onSaveEdit,
  onSendMessage,
  onOpenSchedulePicker,
  onOpenScheduledWindow,
  onOpenPhotoEditor,
  onEnqueueFiles,
  onCancelUpload,
  onTogglePauseUpload,
  onRecordingActivityChange,
  onUnblock,
}: MessageComposerProps) {
  const [isAttachMenuOpen, setIsAttachMenuOpen] = useState(false);
  const [isSendOptionsOpen, setIsSendOptionsOpen] = useState(false);
  const [isHoldingSend, setIsHoldingSend] = useState(false);
  const [selectionRange, setSelectionRange] = useState<{
    start: number;
    end: number;
  } | null>(null);
  const [selectionBarMode, setSelectionBarMode] = useState<'actions' | 'format'>('actions');
  const [copiedSelectionNotice, setCopiedSelectionNotice] = useState(false);
  const [pendingAttachment, setPendingAttachment] =
    useState<MessageAttachment | null>(null);

  // Hold-to-Record & Tap-to-Lock Voice Note State
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingLocked, setIsRecordingLocked] = useState(false);
  const [isCancellingVoice, setIsCancellingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordingPulseTick, setRecordingPulseTick] = useState(0);
  const [noiseCancelEnabled, setNoiseCancelEnabled] = useState(true);
  const [isVoiceViewOnce, setIsVoiceViewOnce] = useState(false);

  // Circular Video Note Recorder State
  const [isVideoRecording, setIsVideoRecording] = useState(false);
  const [videoSeconds, setVideoSeconds] = useState(0);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);
  const videoStreamRef = useRef<MediaStream | null>(null);

  // Inline Poll Builder State (Standard, Multiple-Choice, Quiz Mode, Open/Anonymous)
  const [isPollBuilderOpen, setIsPollBuilderOpen] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [pollIsQuiz, setPollIsQuiz] = useState(false);
  const [pollIsMultiple, setPollIsMultiple] = useState(false);
  const [pollIsAnonymous, setPollIsAnonymous] = useState(true);
  const [pollCorrectIdx, setPollCorrectIdx] = useState(0);
  const [pollExplanation, setPollExplanation] = useState('');

  const [editText, setEditText] = useState('');

  const composerRootRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const recordStartTimeRef = useRef<number>(0);
  const recordStartXRef = useRef<number>(0);
  const recordingSecondsRef = useRef<number>(0);
  const isCancellingRef = useRef<boolean>(false);
  const sendHoldTimerRef = useRef<number | null>(null);
  const sendLongPressTriggeredRef = useRef<boolean>(false);

  useEffect(() => {
    recordingSecondsRef.current = recordingSeconds;
  }, [recordingSeconds]);

  useEffect(() => {
    if (editingMessage) {
      setEditText(editingMessage.text);
      setIsAttachMenuOpen(false);
      setIsPollBuilderOpen(false);
      window.setTimeout(() => textareaRef.current?.focus(), 40);
    } else {
      setEditText('');
    }
  }, [editingMessage]);

  useEffect(() => {
    if (!isAttachMenuOpen && !isSendOptionsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        composerRootRef.current &&
        !composerRootRef.current.contains(e.target as Node)
      ) {
        setIsAttachMenuOpen(false);
        setIsSendOptionsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAttachMenuOpen(false);
        setIsSendOptionsOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isAttachMenuOpen, isSendOptionsOpen]);

  useEffect(() => {
    return () => {
      if (sendHoldTimerRef.current !== null) {
        window.clearTimeout(sendHoldTimerRef.current);
      }
    };
  }, []);

  const activeValue = editingMessage ? editText : draft;

  const checkTextareaSelection = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (start !== end && end > start) {
      setSelectionRange((prev) =>
        prev && prev.start === start && prev.end === end ? prev : { start, end }
      );
    } else {
      setSelectionRange((prev) => (prev === null ? prev : null));
      setSelectionBarMode('actions');
    }
  }, []);

  useEffect(() => {
    const onSelectionChange = () => {
      if (document.activeElement === textareaRef.current) {
        checkTextareaSelection();
      }
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, [checkTextareaSelection]);

  // Clear selection bar on conversation switch
  useEffect(() => {
    setSelectionRange(null);
    setSelectionBarMode('actions');
  }, [conversationId]);

  const syncTextareaHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el || el.clientWidth === 0 || el.offsetParent === null) return;
    el.style.height = 'auto';
    const nextHeight = Math.max(40, Math.min(el.scrollHeight, 120));
    el.style.height = `${nextHeight}px`;
  }, []);

  useLayoutEffect(() => {
    syncTextareaHeight();
    const rafId = window.requestAnimationFrame(syncTextareaHeight);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeValue, isThreadVisible, conversationId, editingMessage, syncTextareaHeight]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          syncTextareaHeight();
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [syncTextareaHeight]);

  // Voice recording elapsed timer + waveform pulse
  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    const pulse = window.setInterval(() => {
      setRecordingPulseTick((t) => (t + 1) % LIVE_WAVEFORM_SEEDS.length);
    }, 180);
    return () => {
      window.clearInterval(id);
      window.clearInterval(pulse);
    };
  }, [isRecording]);

  const onRecordingActivityRef = useRef(onRecordingActivityChange);
  onRecordingActivityRef.current = onRecordingActivityChange;
  const wasRecordingActiveRef = useRef(false);

  // Notify live recording activity status only on transitions
  useEffect(() => {
    const active = isRecording || isVideoRecording;
    if (active === wasRecordingActiveRef.current) return;
    wasRecordingActiveRef.current = active;
    onRecordingActivityRef.current?.(active ? 'recording' : null);
  }, [isRecording, isVideoRecording]);

  // Circular video note timer & optional camera stream cleanup
  useEffect(() => {
    if (!isVideoRecording) {
      if (videoStreamRef.current) {
        videoStreamRef.current.getTracks().forEach((t) => t.stop());
        videoStreamRef.current = null;
      }
      return;
    }
    const id = window.setInterval(() => {
      setVideoSeconds((s) => s + 1);
    }, 1000);

    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: 'user', width: 320, height: 320 }, audio: false })
        .then((stream) => {
          videoStreamRef.current = stream;
          if (videoPreviewRef.current) {
            videoPreviewRef.current.srcObject = stream;
          }
        })
        .catch(() => {
          // Headless / camera-less fallback renders crystal studio preview
        });
    }
    return () => {
      window.clearInterval(id);
      if (videoStreamRef.current) {
        videoStreamRef.current.getTracks().forEach((t) => t.stop());
        videoStreamRef.current = null;
      }
    };
  }, [isVideoRecording]);

  const canSend = editingMessage
    ? editText.trim().length > 0
    : draft.trim().length > 0 || pendingAttachment !== null;

  const isSlowModeBlocked = !editingMessage && slowModeRemainingSeconds > 0;

  const clearSendHold = () => {
    setIsHoldingSend(false);
    if (sendHoldTimerRef.current !== null) {
      window.clearTimeout(sendHoldTimerRef.current);
      sendHoldTimerRef.current = null;
    }
  };

  const applyRichFormat = (
    prefix: string,
    suffix: string,
    placeholder: string
  ) => {
    const el = textareaRef.current;
    const current = editingMessage ? editText : draft;
    const start = selectionRange?.start ?? el?.selectionStart ?? current.length;
    const end = selectionRange?.end ?? el?.selectionEnd ?? current.length;
    const selected = current.slice(start, end) || placeholder;
    const next =
      current.slice(0, start) + prefix + selected + suffix + current.slice(end);
    if (editingMessage) {
      setEditText(next);
    } else {
      onDraftChange(next);
    }
    setSelectionRange(null);
    setSelectionBarMode('actions');
    window.setTimeout(() => {
      if (!el) return;
      el.focus();
      const caret = start + prefix.length + selected.length + suffix.length;
      el.setSelectionRange(caret, caret);
    }, 15);
  };

  const handleCopySelection = () => {
    if (!selectionRange) return;
    const selected = activeValue.slice(selectionRange.start, selectionRange.end);
    if (!selected) return;
    void navigator.clipboard
      ?.writeText(selected)
      .then(() => {
        setCopiedSelectionNotice(true);
        window.setTimeout(() => {
          setCopiedSelectionNotice(false);
          setSelectionRange(null);
          setSelectionBarMode('actions');
        }, 700);
      })
      .catch(() => {
        setSelectionRange(null);
      });
  };

  const handleCutSelection = () => {
    if (!selectionRange) return;
    const { start, end } = selectionRange;
    const selected = activeValue.slice(start, end);
    if (!selected) return;
    void navigator.clipboard?.writeText(selected).catch(() => {});
    const next = activeValue.slice(0, start) + activeValue.slice(end);
    if (editingMessage) {
      setEditText(next);
    } else {
      onDraftChange(next);
    }
    setSelectionRange(null);
    setSelectionBarMode('actions');
    window.setTimeout(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(start, start);
    }, 15);
  };

  const handleSelectAllText = () => {
    const el = textareaRef.current;
    if (!el || activeValue.length === 0) return;
    el.focus();
    el.setSelectionRange(0, activeValue.length);
    setSelectionRange({ start: 0, end: activeValue.length });
  };

  const handleSubmit = (silentOverride = false) => {
    if (!canSend || isSlowModeBlocked) return;
    if (editingMessage) {
      onSaveEdit(editingMessage.id, editText);
      return;
    }
    onSendMessage({
      text: draft,
      attachment: pendingAttachment ?? undefined,
      isSilent: silentOverride,
    });
    setPendingAttachment(null);
    setIsAttachMenuOpen(false);
    setIsSendOptionsOpen(false);
    setSelectionRange(null);
    setSelectionBarMode('actions');
  };

  const handleOpenSchedulePicker = () => {
    if (!canSend || editingMessage || !onOpenSchedulePicker) return;
    setIsAttachMenuOpen(false);
    setIsSendOptionsOpen(false);
    onOpenSchedulePicker({
      text: draft,
      attachment: pendingAttachment ?? undefined,
      onScheduledClear: () => setPendingAttachment(null),
    });
  };

  const resetRecording = () => {
    setIsRecording(false);
    setIsRecordingLocked(false);
    setIsCancellingVoice(false);
    setIsVoiceViewOnce(false);
    isCancellingRef.current = false;
    setRecordingSeconds(0);
    recordingSecondsRef.current = 0;
  };

  const handleStopRecording = () => {
    const duration = Math.max(2, recordingSecondsRef.current);
    const viewOnce = isVoiceViewOnce;
    const cleanVoice = noiseCancelEnabled;
    resetRecording();
    onSendMessage({
      text: '',
      isSilent: false,
      attachment: {
        id: `att-voice-${Date.now()}`,
        type: 'audio',
        title: viewOnce
          ? 'View-Once Voice Note'
          : cleanVoice
            ? 'Studio Voice Note (AI Clean)'
            : 'Voice Note',
        isViewOnce: viewOnce,
        durationSeconds: duration,
        waveform: [
          0.25, 0.55, 0.8, 0.42, 0.9, 0.65, 0.4, 0.72, 0.88, 0.52,
          0.35, 0.76, 0.6, 0.48, 0.82, 0.58, 0.36, 0.7, 0.46, 0.3,
        ],
      },
    });
  };

  const handleSendVideoNote = () => {
    const duration = Math.max(3, videoSeconds);
    setIsVideoRecording(false);
    setVideoSeconds(0);
    onSendMessage({
      text: '',
      isSilent: false,
      attachment: {
        id: `att-vnote-${Date.now()}`,
        type: 'video-note',
        title: 'Circular Video Note',
        durationSeconds: duration,
        url: 'sim:video-note',
      },
    });
  };

  // Keep hold-to-record tracking active globally even when mic button unmounts into recording bar
  const onSendVoiceRef = useRef<() => void>(() => {});
  onSendVoiceRef.current = handleStopRecording;

  useEffect(() => {
    if (!isRecording || isRecordingLocked) return;

    const onWindowPointerMove = (e: PointerEvent) => {
      const dx = e.clientX - recordStartXRef.current;
      const nextCancel = dx < -65;
      if (nextCancel !== isCancellingRef.current) {
        isCancellingRef.current = nextCancel;
        setIsCancellingVoice(nextCancel);
      }
    };

    const onWindowPointerEnd = () => {
      if (isCancellingRef.current) {
        resetRecording();
        return;
      }
      const heldMs = Date.now() - recordStartTimeRef.current;
      if (heldMs >= 450) {
        onSendVoiceRef.current();
      } else {
        setIsRecordingLocked(true);
      }
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
    };
  }, [isRecording, isRecordingLocked]);

  // Hold-to-Record ("bosib turib gapirib yuborsa bo'lsin, qoyvorsa ketadi") + Tap Fallback
  const handleMicPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setIsAttachMenuOpen(false);
    setIsPollBuilderOpen(false);
    recordStartTimeRef.current = Date.now();
    recordStartXRef.current = e.clientX;
    isCancellingRef.current = false;
    setIsCancellingVoice(false);
    setIsRecordingLocked(false);
    setRecordingSeconds(0);
    recordingSecondsRef.current = 0;
    setIsRecording(true);
  };

  const handleSendPoll = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanQ = pollQuestion.trim();
    const validOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (!cleanQ || validOpts.length < 2) return;
    const baseTs = Date.now();
    const builtOptions = validOpts.map((text, idx) => ({
      id: `opt-${idx + 1}-${baseTs}`,
      text,
      voterIds: [],
    }));
    const clampedCorrectIdx = Math.min(pollCorrectIdx, builtOptions.length - 1);

    onSendMessage({
      text: '',
      isSilent: false,
      attachment: {
        id: `att-poll-${baseTs}`,
        type: 'poll',
        title: cleanQ,
        poll: {
          question: cleanQ,
          isAnonymous: pollIsAnonymous,
          isMultipleChoice: pollIsQuiz ? false : pollIsMultiple,
          correctOptionId: pollIsQuiz ? builtOptions[clampedCorrectIdx]?.id : undefined,
          explanation: pollIsQuiz && pollExplanation.trim() ? pollExplanation.trim() : undefined,
          options: builtOptions,
        },
      },
    });
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollIsQuiz(false);
    setPollIsMultiple(false);
    setPollIsAnonymous(true);
    setPollCorrectIdx(0);
    setPollExplanation('');
    setIsPollBuilderOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setIsAttachMenuOpen(false);
    e.target.value = '';
    if (onOpenPhotoEditor) {
      onOpenPhotoEditor(objectUrl, file.name);
      return;
    }
    setPendingAttachment({
      id: `att-file-${Date.now()}`,
      type: 'image',
      title: file.name,
      subtitle: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      url: objectUrl,
    });
  };

  const handleDocumentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;
    setIsAttachMenuOpen(false);
    e.target.value = '';
    if (onEnqueueFiles) {
      onEnqueueFiles(files);
      return;
    }
    const file = files[0];
    const objectUrl = URL.createObjectURL(file);
    const ext = file.name.includes('.')
      ? file.name.split('.').pop()?.toUpperCase() ?? 'FILE'
      : 'FILE';
    const sizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    setPendingAttachment({
      id: `att-doc-${Date.now()}`,
      type: 'file',
      title: file.name,
      fileExtension: ext,
      fileSizeLabel: sizeLabel,
      subtitle: `${ext} · ${sizeLabel}`,
      url: objectUrl,
    });
  };

  const pollReady =
    pollQuestion.trim().length > 0 &&
    pollOptions.filter((o) => o.trim().length > 0).length >= 2;

  if (isBlocked) {
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-2.5 pb-2.5 sm:px-3 sm:pb-3 md:px-5 md:pb-4">
        <div className="pointer-events-auto lg-composer-dock mx-auto flex max-w-4xl items-center justify-between gap-3 rounded-[24px] sm:rounded-[26px] px-3.5 py-2.5 sm:px-4 sm:py-3">
          <div className="flex items-center gap-2.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
            <ShieldOff className="h-4 w-4 shrink-0 stroke-[1.7]" />
            <span>You blocked {recipientName}. Unblock to continue messaging.</span>
          </div>
          {onUnblock && (
            <button
              type="button"
              onClick={onUnblock}
              className="lg-crystal-control shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold text-zinc-900 dark:text-white"
            >
              Unblock
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-2 pb-2 sm:px-3 sm:pb-3 md:px-5 md:pb-4">
      <div
        ref={composerRootRef}
        className="pointer-events-auto relative mx-auto max-w-4xl"
      >
        {/* Translucent Liquid Glass Attachment Menu */}
        <AnimatePresence>
          {isAttachMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              role="menu"
              aria-label="Attachment options"
              className="lg-popover lg-scroll absolute bottom-full left-0 mb-2.5 max-h-[58dvh] w-[calc(100vw-1.5rem)] max-w-[304px] overflow-y-auto rounded-[24px] p-2"
            >
              <div className="px-3 py-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Attach & Studio Tools
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <ImageIcon className="h-4 w-4 stroke-[1.6]" />
                </span>
                <div>
                  <div>Photo & Studio Editor</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Crop, adjust, RAW 4K or 1× View-Once
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsAttachMenuOpen(false);
                  if (onOpenPhotoEditor) {
                    onOpenPhotoEditor(ARCH_ATTACHMENT_IMAGE, 'Pavilion Light Refraction');
                  } else {
                    setPendingAttachment({
                      id: `att-sample-${Date.now()}`,
                      type: 'image',
                      title: 'Pavilion Light Refraction',
                      subtitle: 'Studio Monograph · 4:3',
                      url: ARCH_ATTACHMENT_IMAGE,
                    });
                  }
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <Camera className="h-4 w-4 stroke-[1.6]" />
                </span>
                <div>
                  <div>Studio Architectural Shot</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Edit & send reference still
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsAttachMenuOpen(false);
                  setVideoSeconds(0);
                  setIsVideoRecording(true);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <Video className="h-4 w-4 stroke-[1.6]" />
                </span>
                <div>
                  <div>Circular Video Note</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Record quick round video message
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsPollBuilderOpen(true);
                  setIsAttachMenuOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <BarChart3 className="h-4 w-4 stroke-[1.6]" />
                </span>
                <div>
                  <div>Poll & Quiz Builder</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Quiz, multi-choice, or open vote
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => docInputRef.current?.click()}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <FileText className="h-4 w-4 stroke-[1.6]" />
                </span>
                <div>
                  <div>Document / Code / PDF</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Queue multi-file upload with progress
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setPendingAttachment({
                    id: `att-music-${Date.now()}`,
                    type: 'audio',
                    title: 'Aether Refraction (Studio Master)',
                    artist: 'Vesper Acoustic Lab',
                    isMusicTrack: true,
                    durationSeconds: 184,
                    waveform: [0.3, 0.72, 0.9, 0.54, 0.86, 0.68, 0.94, 0.62, 0.8, 0.45, 0.76, 0.88, 0.52, 0.7, 0.4, 0.64],
                  });
                  setIsAttachMenuOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <Music className="h-4 w-4 stroke-[1.6]" />
                </span>
                <div>
                  <div>Studio Music Track</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Share playable MP3 / FLAC card
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setPendingAttachment({
                    id: `att-gif-${Date.now()}`,
                    type: 'gif',
                    title: 'Caustic Ripple Loop',
                    subtitle: '60 FPS Monochrome Loop',
                    url: ARCH_ATTACHMENT_IMAGE,
                  });
                  setIsAttachMenuOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <Film className="h-4 w-4 stroke-[1.6]" />
                </span>
                <div>
                  <div>Studio GIF Loop</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Animated monochrome preview
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setPendingAttachment({
                    id: `att-loc-${Date.now()}`,
                    type: 'location',
                    title: 'Apple Park Glass Pavilion',
                    subtitle: '1 Apple Park Way, Cupertino',
                    coordinates: '37.3346° N, 122.0090° W',
                  });
                  setIsAttachMenuOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <MapPin className="h-4 w-4 stroke-[1.6]" />
                </span>
                <div>
                  <div>Current Location</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Share spatial coordinates
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setPendingAttachment({
                    id: `att-contact-${Date.now()}`,
                    type: 'contact',
                    title: 'Nadia Lindqvist',
                    subtitle: 'Glass Fabrication Lead · Stockholm',
                  });
                  setIsAttachMenuOpen(false);
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <UserCheck className="h-4 w-4 stroke-[1.6]" />
                </span>
                <div>
                  <div>Share Contact Card</div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Send studio colleague
                  </div>
                </div>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hold-to-Open Send Options Popover (Send Without Sound + Schedule Picker + Scheduled Window) */}
        <AnimatePresence>
          {isSendOptionsOpen && canSend && !editingMessage && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 440, damping: 30 }}
              role="menu"
              aria-label="Send options"
              className="lg-popover absolute bottom-full right-0 mb-2.5 w-60 max-w-[calc(100vw-1.5rem)] rounded-[22px] p-1.5"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => handleSubmit(true)}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <BellOff className="h-4 w-4 shrink-0 text-zinc-700 dark:text-zinc-200 stroke-[1.75]" />
                <span>Send without sound</span>
              </button>
              {onOpenSchedulePicker && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleOpenSchedulePicker}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
                >
                  <Clock className="h-4 w-4 shrink-0 text-zinc-700 dark:text-zinc-200 stroke-[1.75]" />
                  <span>Schedule message</span>
                </button>
              )}
              {onOpenScheduledWindow && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsSendOptionsOpen(false);
                    onOpenScheduledWindow();
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <CalendarClock className="h-4 w-4 shrink-0 text-zinc-700 dark:text-zinc-200 stroke-[1.75]" />
                    <span>Scheduled messages</span>
                  </span>
                  {scheduledMessages.length > 0 && (
                    <span className="font-mono-tabular rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-black">
                      {scheduledMessages.length}
                    </span>
                  )}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Context-Aware Floating Text Selection Menu (Copy / Cut / Select All / Format -> Formats) */}
        <AnimatePresence>
          {selectionRange && !isRecording && !isVideoRecording && !isPollBuilderOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
              onMouseDown={(e) => e.preventDefault()}
              onPointerDown={(e) => e.stopPropagation()}
              role="toolbar"
              aria-label="Text selection actions"
              className={`lg-popover absolute bottom-full left-1/2 z-30 mb-2.5 flex -translate-x-1/2 items-center gap-1 rounded-2xl p-1.5 ${
                selectionBarMode === 'format'
                  ? 'w-max max-w-[calc(100vw-1.5rem)] flex-wrap justify-center sm:flex-nowrap'
                  : 'w-max max-w-[calc(100vw-1.25rem)] flex-nowrap'
              }`}
            >
              {selectionBarMode === 'actions' ? (
                <>
                  <button
                    type="button"
                    onClick={handleCopySelection}
                    className="inline-flex h-8 shrink-0 items-center gap-1 sm:gap-1.5 rounded-xl px-2 sm:px-2.5 text-[11.5px] sm:text-xs font-medium text-zinc-900 transition-all hover:bg-black/[0.06] active:scale-95 dark:text-zinc-100 dark:hover:bg-white/12"
                  >
                    {copiedSelectionNotice ? (
                      <motion.span
                        initial={{ scale: 0.75, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="inline-flex items-center gap-1"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied</span>
                      </motion.span>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCutSelection}
                    className="inline-flex h-8 shrink-0 items-center gap-1 sm:gap-1.5 rounded-xl px-2 sm:px-2.5 text-[11.5px] sm:text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] active:scale-95 dark:text-zinc-100 dark:hover:bg-white/12"
                  >
                    <Scissors className="h-3.5 w-3.5" />
                    <span>Cut</span>
                  </button>
                  {selectionRange.end - selectionRange.start < activeValue.length && (
                    <button
                      type="button"
                      onClick={handleSelectAllText}
                      className="inline-flex h-8 shrink-0 items-center rounded-xl px-2 sm:px-2.5 text-[11.5px] sm:text-xs font-medium text-zinc-700 transition-colors hover:bg-black/[0.06] active:scale-95 dark:text-zinc-300 dark:hover:bg-white/12"
                    >
                      Select All
                    </button>
                  )}
                  <div
                    aria-hidden="true"
                    className="mx-0.5 h-4 w-px shrink-0 bg-black/10 dark:bg-white/15"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectionBarMode('format')}
                    aria-label="Open formatting choices for selection"
                    className="inline-flex h-8 shrink-0 items-center gap-1 sm:gap-1.5 rounded-xl bg-zinc-900 px-2.5 sm:px-3 text-[11.5px] sm:text-xs font-semibold text-white transition-transform active:scale-95 dark:bg-white dark:text-black"
                  >
                    <Type className="h-3.5 w-3.5" />
                    <span>Format</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectionBarMode('actions')}
                    aria-label="Back to selection actions"
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-700 dark:text-zinc-200"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRichFormat('**', '**', 'bold')}
                    aria-label="Format bold"
                    title="Bold"
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white"
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRichFormat('*', '*', 'italic')}
                    aria-label="Format italic"
                    title="Italic"
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white"
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRichFormat('__', '__', 'underline')}
                    aria-label="Format underline"
                    title="Underline"
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white"
                  >
                    <Underline className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRichFormat('~~', '~~', 'strike')}
                    aria-label="Format strikethrough"
                    title="Strikethrough"
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white"
                  >
                    <Strikethrough className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRichFormat('`', '`', 'code')}
                    aria-label="Format inline code"
                    title="Monospace"
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRichFormat('```ts\n', '\n```', 'const glass = 1.52;')}
                    aria-label="Format code block"
                    title="Code Block"
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white"
                  >
                    <Terminal className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRichFormat('> ', '', 'quote')}
                    aria-label="Format quote"
                    title="Quote"
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white"
                  >
                    <Quote className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRichFormat('||', '||', 'spoiler')}
                    aria-label="Format spoiler"
                    title="Spoiler"
                    className="lg-crystal-control inline-flex h-8 shrink-0 items-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold text-zinc-900 dark:text-white"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Spoiler</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRichFormat('[', '](https://vesper.glass)', 'link')}
                    aria-label="Insert markdown link"
                    title="Link"
                    className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Circular Video Note Recorder Overlay */}
        <AnimatePresence>
          {isVideoRecording && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.94 }}
              className="lg-popover absolute bottom-full right-0 mb-2.5 flex max-w-[calc(100vw-1.5rem)] flex-col items-center gap-3 rounded-[28px] p-4"
            >
              <div className="relative h-40 w-40 overflow-hidden rounded-full border-2 border-zinc-900/70 bg-zinc-950 shadow-xl dark:border-white/60">
                <video
                  ref={videoPreviewRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full object-cover grayscale"
                />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-black/55 via-transparent to-black/20">
                  <span className="font-mono-tabular rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    REC · {formatDuration(videoSeconds)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsVideoRecording(false);
                    setVideoSeconds(0);
                  }}
                  className="lg-crystal-control rounded-full px-3.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSendVideoNote}
                  className="rounded-full bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
                >
                  Send Video Note
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden="true"
        />
        <input
          ref={docInputRef}
          type="file"
          multiple
          accept=".pdf,.txt,.md,.doc,.docx,.zip,.json,.csv,.svg,.ts,.tsx,.glsl"
          onChange={handleDocumentChange}
          className="hidden"
          aria-hidden="true"
        />

        {/* Composer Glass Dock */}
        <div className="lg-composer-dock rounded-[26px] p-2">
          {/* Active Upload Progress Ring Queue */}
          <AnimatePresence>
            {uploadQueue.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-2 space-y-1.5 overflow-hidden"
              >
                {uploadQueue.map((item) => {
                  const pct = Math.min(100, Math.max(0, Math.round(item.progress)));
                  const r = 11;
                  const circ = 2 * Math.PI * r;
                  const dashOffset = circ - (pct / 100) * circ;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2.5 rounded-2xl border border-black/10 bg-black/[0.04] px-3 py-1.5 dark:border-white/12 dark:bg-white/[0.06]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative flex h-7 w-7 shrink-0 items-center justify-center">
                          <svg className="h-7 w-7 -rotate-90" viewBox="0 0 28 28">
                            <circle
                              cx="14"
                              cy="14"
                              r={r}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              className="text-black/10 dark:text-white/15"
                            />
                            <circle
                              cx="14"
                              cy="14"
                              r={r}
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              strokeDasharray={circ}
                              strokeDashoffset={dashOffset}
                              strokeLinecap="round"
                              className="text-zinc-900 transition-all duration-150 dark:text-white"
                            />
                          </svg>
                          <span className="font-mono-tabular absolute text-[8px] font-bold text-zinc-800 dark:text-zinc-100">
                            {pct}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-zinc-900 dark:text-white">
                            {item.fileName}
                          </div>
                          <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                            {item.isPaused ? 'Paused' : 'Uploading'} · {item.fileSizeLabel} ({pct}%)
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {onTogglePauseUpload && (
                          <button
                            type="button"
                            onClick={() => onTogglePauseUpload(item.id)}
                            aria-label={item.isPaused ? 'Resume upload' : 'Pause upload'}
                            className="lg-crystal-control flex h-7 w-7 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
                          >
                            {item.isPaused ? (
                              <Play className="h-3 w-3" />
                            ) : (
                              <Pause className="h-3 w-3" />
                            )}
                          </button>
                        )}
                        {onCancelUpload && (
                          <button
                            type="button"
                            onClick={() => onCancelUpload(item.id)}
                            aria-label="Cancel upload"
                            className="lg-crystal-control flex h-7 w-7 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Offline Queue & Slow Mode Status Strip */}
          {(isOffline || isSlowModeBlocked) && (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {isOffline && (
                <div className="flex items-center gap-1.5 rounded-full border border-black/10 bg-black/[0.05] px-3 py-1 text-[11px] font-medium text-zinc-700 dark:border-white/12 dark:bg-white/[0.07] dark:text-zinc-200">
                  <WifiOff className="h-3 w-3 shrink-0" />
                  <span>Offline — messages will queue and auto-send on reconnect</span>
                </div>
              )}
              {isSlowModeBlocked && (
                <div className="font-mono-tabular flex items-center gap-1.5 rounded-full border border-black/10 bg-black/[0.05] px-3 py-1 text-[11px] font-semibold text-zinc-800 dark:border-white/12 dark:bg-white/[0.08] dark:text-zinc-100">
                  <Clock className="h-3 w-3 shrink-0" />
                  <span>Slow mode · {slowModeRemainingSeconds}s remaining</span>
                </div>
              )}
            </div>
          )}

          {/* Inline Poll & Quiz Builder Strip */}
          <AnimatePresence>
            {isPollBuilderOpen && (
              <motion.form
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handleSendPoll}
                className="overflow-hidden"
              >
                <div className="lg-scroll mb-2 max-h-[54dvh] space-y-2 overflow-y-auto rounded-2xl border border-black/10 bg-black/[0.04] p-3 dark:border-white/12 dark:bg-white/[0.05]">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-700 dark:text-zinc-300">
                      <BarChart3 className="h-3.5 w-3.5" />
                      <span>{pollIsQuiz ? 'New Quiz Poll' : 'New Poll'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPollBuilderOpen(false)}
                      aria-label="Cancel poll"
                      className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-500 hover:bg-black/10 dark:text-zinc-400 dark:hover:bg-white/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Mode Pills */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPollIsQuiz((q) => !q)}
                      className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-all ${
                        pollIsQuiz
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                          : 'lg-crystal-control text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      Quiz Mode
                    </button>
                    {!pollIsQuiz && (
                      <button
                        type="button"
                        onClick={() => setPollIsMultiple((m) => !m)}
                        className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-all ${
                          pollIsMultiple
                            ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                            : 'lg-crystal-control text-zinc-700 dark:text-zinc-300'
                        }`}
                      >
                        Multiple Choice
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPollIsAnonymous((a) => !a)}
                      className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-all ${
                        !pollIsAnonymous
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                          : 'lg-crystal-control text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {pollIsAnonymous ? 'Anonymous' : 'Open Voting'}
                    </button>
                  </div>

                  <input
                    type="text"
                    value={pollQuestion}
                    onChange={(e) => setPollQuestion(e.target.value)}
                    placeholder="Ask a question..."
                    aria-label="Poll question"
                    autoFocus
                    className="h-9 w-full rounded-xl border border-black/12 bg-white/75 px-3 text-xs font-medium text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:border-white/14 dark:bg-black/40 dark:text-white dark:placeholder:text-zinc-500"
                  />

                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-1">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) =>
                            setPollOptions((prev) =>
                              prev.map((item, i) => (i === idx ? e.target.value : item))
                            )
                          }
                          placeholder={`Option ${idx + 1}`}
                          aria-label={`Poll option ${idx + 1}`}
                          className="h-8 flex-1 rounded-xl border border-black/10 bg-white/60 px-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/12 dark:bg-black/35 dark:text-white"
                        />
                        {pollIsQuiz && (
                          <button
                            type="button"
                            onClick={() => setPollCorrectIdx(idx)}
                            aria-label={`Mark option ${idx + 1} as correct answer`}
                            title="Correct answer"
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-[11px] font-bold transition-all ${
                              pollCorrectIdx === idx
                                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                                : 'border-black/10 bg-white/60 text-zinc-500 dark:border-white/12 dark:bg-black/30'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {pollIsQuiz && (
                    <input
                      type="text"
                      value={pollExplanation}
                      onChange={(e) => setPollExplanation(e.target.value)}
                      placeholder="Optional explanation shown after voting..."
                      aria-label="Quiz explanation"
                      className="h-8 w-full rounded-xl border border-black/10 bg-white/60 px-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/12 dark:bg-black/35 dark:text-white"
                    />
                  )}

                  <div className="flex items-center justify-between pt-0.5">
                    {pollOptions.length < 4 ? (
                      <button
                        type="button"
                        onClick={() => setPollOptions((prev) => [...prev, ''])}
                        className="lg-crystal-control rounded-full px-3 py-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        + Add option
                      </button>
                    ) : (
                      <span className="text-[11px] text-zinc-500">Max 4 options</span>
                    )}

                    <button
                      type="submit"
                      disabled={!pollReady}
                      className="rounded-full bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white transition-transform active:scale-95 disabled:opacity-40 dark:bg-white dark:text-black"
                    >
                      {pollIsQuiz ? 'Send Quiz' : 'Send Poll'}
                    </button>
                  </div>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {/* Editing Context Strip */}
          <AnimatePresence>
            {editingMessage && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mb-2 flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.04] px-3.5 py-2 dark:border-white/12 dark:bg-white/[0.06]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Pencil className="h-3.5 w-3.5 shrink-0 text-zinc-700 dark:text-zinc-200 stroke-[1.8]" />
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">
                        Editing message
                      </div>
                      <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {editingMessage.text}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelEdit}
                    aria-label="Cancel editing"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-black/[0.07] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Reply Context Strip (Supports Partial Selection Quotes) */}
          <AnimatePresence>
            {!editingMessage && replyTo && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mb-2 flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.04] px-3.5 py-2 dark:border-white/12 dark:bg-white/[0.06]">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">
                      Replying to {replyTo.senderName}
                      {replyTo.quotedText ? ' · Partial Quote' : ''}
                    </div>
                    <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {replyTo.quotedText ? `“${replyTo.quotedText}”` : replyTo.previewText}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelReply}
                    aria-label="Cancel reply"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-black/[0.07] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scheduled Messages Compact Banner (Opens Dedicated Window) */}
          <AnimatePresence>
            {scheduledMessages.length > 0 && onOpenScheduledWindow && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <button
                  type="button"
                  onClick={onOpenScheduledWindow}
                  className="mb-2 flex w-full items-center justify-between gap-2 rounded-2xl border border-black/10 bg-black/[0.04] px-3.5 py-2 text-left transition-colors hover:bg-black/[0.07] dark:border-white/12 dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
                >
                  <div className="flex min-w-0 items-center gap-2 text-xs">
                    <CalendarClock className="h-3.5 w-3.5 shrink-0 text-zinc-700 dark:text-zinc-200" />
                    <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                      {scheduledMessages.length}{' '}
                      {scheduledMessages.length === 1
                        ? 'scheduled message'
                        : 'scheduled messages'}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                    Manage →
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pending Attachment Preview Strip */}
          <AnimatePresence>
            {!editingMessage && pendingAttachment && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mb-2 flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.04] px-3 py-2 dark:border-white/14 dark:bg-white/[0.07]">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {pendingAttachment.type === 'image' && pendingAttachment.url ? (
                      <img
                        src={pendingAttachment.url}
                        alt={pendingAttachment.title ?? 'Attachment preview'}
                        referrerPolicy="no-referrer"
                        className="h-10 w-10 rounded-xl border border-black/15 object-cover grayscale dark:border-white/20"
                      />
                    ) : (
                      <div className="lg-crystal-control flex h-10 w-10 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                        {pendingAttachment.type === 'location' ? (
                          <MapPin className="h-4 w-4" />
                        ) : pendingAttachment.type === 'file' ? (
                          <FileText className="h-4 w-4" />
                        ) : (
                          <UserCheck className="h-4 w-4" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-zinc-900 dark:text-white">
                        {pendingAttachment.title}
                      </div>
                      {pendingAttachment.subtitle && (
                        <div className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {pendingAttachment.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingAttachment(null)}
                    aria-label="Remove attachment"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-black/[0.07] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Input / Active Voice Recording Row */}
          {isRecording ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-zinc-900 animate-pulse dark:bg-white" />
                <span className="font-mono-tabular text-xs font-semibold text-zinc-900 dark:text-white">
                  {formatDuration(recordingSeconds)}
                </span>

                {/* Live Animated Monochrome Waveform */}
                <div className="flex h-4 w-16 sm:w-24 items-center gap-[2px]">
                  {LIVE_WAVEFORM_SEEDS.slice(0, 10).map((seed, idx) => {
                    const dynamicH = Math.round(
                      (0.28 +
                        ((seed + ((idx + recordingPulseTick) % 4) * 0.14) % 0.72)) *
                        100
                    );
                    return (
                      <span
                        key={idx}
                        style={{ height: `${Math.min(100, dynamicH)}%` }}
                        className="w-[2.5px] flex-1 rounded-full bg-zinc-700 transition-all duration-150 dark:bg-zinc-200"
                      />
                    );
                  })}
                </div>

                <span className="truncate text-xs text-zinc-600 dark:text-zinc-300">
                  {isCancellingVoice
                    ? 'Release to discard'
                    : isRecordingLocked
                      ? 'Hands-free'
                      : 'Slide left to cancel'}
                </span>
              </div>

              {isRecordingLocked ? (
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNoiseCancelEnabled((n) => !n)}
                    aria-label="Toggle AI noise cancellation"
                    className={`inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition-all ${
                      noiseCancelEnabled
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                        : 'lg-crystal-control text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    <AudioLines className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">AI Noise</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsVoiceViewOnce((v) => !v)}
                    aria-label="Toggle view-once voice note"
                    className={`inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition-all ${
                      isVoiceViewOnce
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                        : 'lg-crystal-control text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    <span>1×</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetRecording}
                    aria-label="Discard voice recording"
                    className="lg-crystal-control h-9 rounded-full px-3 text-xs font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleStopRecording}
                    aria-label="Send voice note"
                    className="flex h-9 items-center gap-1.5 rounded-full bg-zinc-900 px-3.5 text-xs font-semibold text-white shadow-md transition-transform active:scale-95 dark:bg-white dark:text-black"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    <span>Send</span>
                  </button>
                </div>
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white shadow-md dark:bg-white dark:text-black">
                  <Mic className="h-[17px] w-[17px] animate-pulse stroke-[1.9]" />
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-end gap-1.5 sm:gap-2">
              {!editingMessage && (
                <button
                  type="button"
                  onClick={() => setIsAttachMenuOpen((o) => !o)}
                  aria-label="Open attachment menu"
                  aria-expanded={isAttachMenuOpen}
                  className={`lg-crystal-control flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-700 transition-transform active:scale-95 touch-manipulation dark:text-zinc-200 ${
                    isAttachMenuOpen
                      ? 'rotate-45 bg-zinc-900 text-white dark:bg-white/20 dark:text-white'
                      : ''
                  }`}
                >
                  <Plus className="h-[18px] w-[18px] stroke-[1.8]" />
                </button>
              )}

              <textarea
                ref={textareaRef}
                rows={1}
                value={activeValue}
                onChange={(e) => {
                  const val = e.target.value;
                  if (editingMessage) {
                    setEditText(val);
                  } else {
                    onDraftChange(val);
                  }
                  window.requestAnimationFrame(checkTextareaSelection);
                }}
                onSelect={checkTextareaSelection}
                onMouseUp={checkTextareaSelection}
                onKeyUp={checkTextareaSelection}
                onTouchEnd={() => window.setTimeout(checkTextareaSelection, 40)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && !e.altKey) {
                    const k = e.key.toLowerCase();
                    if (k === 'b') {
                      e.preventDefault();
                      applyRichFormat('**', '**', 'bold');
                      return;
                    }
                    if (k === 'i') {
                      e.preventDefault();
                      applyRichFormat('*', '*', 'italic');
                      return;
                    }
                    if (k === 'u') {
                      e.preventDefault();
                      applyRichFormat('__', '__', 'underline');
                      return;
                    }
                    if (k === 'p' && e.shiftKey) {
                      e.preventDefault();
                      applyRichFormat('||', '||', 'spoiler');
                      return;
                    }
                  }
                  if (e.key === 'Escape') {
                    if (selectionRange) {
                      e.preventDefault();
                      setSelectionRange(null);
                      setSelectionBarMode('actions');
                      return;
                    }
                    if (editingMessage) {
                      e.preventDefault();
                      onCancelEdit();
                      return;
                    }
                  }
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder={
                  editingMessage
                    ? 'Edit your message...'
                    : `Message ${recipientName}...`
                }
                aria-label={
                  editingMessage ? 'Edit message text' : `Message ${recipientName}`
                }
                className="no-scrollbar max-h-[120px] min-h-[40px] flex-1 resize-none overflow-y-auto bg-transparent px-2 py-2 text-[16px] sm:text-[14.5px] leading-snug text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:text-white dark:placeholder:text-zinc-400"
              />

              {!canSend && !editingMessage ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  {scheduledMessages.length > 0 && onOpenScheduledWindow && (
                    <button
                      type="button"
                      onClick={onOpenScheduledWindow}
                      title="Open scheduled messages"
                      aria-label="Open scheduled messages"
                      className="lg-crystal-control relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-700 transition-transform active:scale-95 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
                    >
                      <CalendarClock className="h-[17px] w-[17px] stroke-[1.7]" />
                      <span className="font-mono-tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-zinc-900 px-1 text-[9.5px] font-bold text-white dark:bg-white dark:text-black">
                        {scheduledMessages.length}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onPointerDown={handleMicPointerDown}
                    title="Hold to speak & release to send, or tap to lock"
                    aria-label="Hold to record voice note"
                    className="lg-crystal-control flex h-10 w-10 shrink-0 touch-none select-none items-center justify-center rounded-full text-zinc-700 transition-all hover:text-zinc-950 active:scale-95 dark:text-zinc-300 dark:hover:text-white"
                  >
                    <Mic className="h-[17px] w-[17px] stroke-[1.7]" />
                  </button>
                </div>
              ) : (
                <motion.button
                  type="button"
                  disabled={isSlowModeBlocked}
                  initial={{ scale: 0.85, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileTap={{ scale: 0.9 }}
                  onPointerDown={(e) => {
                    if (editingMessage || isSlowModeBlocked) return;
                    if (e.button !== 0 && e.pointerType === 'mouse') return;
                    sendLongPressTriggeredRef.current = false;
                    clearSendHold();
                    setIsHoldingSend(true);
                    sendHoldTimerRef.current = window.setTimeout(() => {
                      sendLongPressTriggeredRef.current = true;
                      setIsHoldingSend(false);
                      setIsAttachMenuOpen(false);
                      setIsSendOptionsOpen(true);
                    }, 340);
                  }}
                  onPointerUp={clearSendHold}
                  onPointerCancel={clearSendHold}
                  onPointerLeave={clearSendHold}
                  onContextMenu={(e) => {
                    if (editingMessage) return;
                    e.preventDefault();
                    e.stopPropagation();
                    clearSendHold();
                    setIsAttachMenuOpen(false);
                    setIsSendOptionsOpen(true);
                  }}
                  onClick={() => {
                    if (sendLongPressTriggeredRef.current) {
                      sendLongPressTriggeredRef.current = false;
                      return;
                    }
                    handleSubmit(false);
                  }}
                  title={
                    isSlowModeBlocked
                      ? `Slow mode active (${slowModeRemainingSeconds}s)`
                      : editingMessage
                        ? 'Save edit'
                        : 'Tap to send · Hold for silent or scheduled send'
                  }
                  aria-label={
                    isSlowModeBlocked
                      ? `Slow mode active, ${slowModeRemainingSeconds} seconds left`
                      : editingMessage
                        ? 'Save edited message'
                        : 'Send message (hold for silent or schedule options)'
                  }
                  aria-expanded={!editingMessage ? isSendOptionsOpen : undefined}
                  className="relative flex h-10 w-10 shrink-0 touch-none select-none items-center justify-center rounded-full bg-zinc-900 text-white shadow-[0_4px_18px_rgba(0,0,0,0.2)] transition-opacity hover:opacity-95 disabled:opacity-50 dark:bg-white dark:text-black dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_18px_rgba(255,255,255,0.28)]"
                >
                  {isHoldingSend && (
                    <span
                      aria-hidden="true"
                      className="vesper-hold-ring pointer-events-none absolute inset-0 rounded-full border-2 border-zinc-900/50 dark:border-white/75"
                    />
                  )}
                  {isSlowModeBlocked ? (
                    <span className="font-mono-tabular text-[11px] font-bold">
                      {slowModeRemainingSeconds}s
                    </span>
                  ) : editingMessage ? (
                    <Check className="h-[18px] w-[18px] stroke-[2.2]" />
                  ) : (
                    <ArrowUp className="h-[18px] w-[18px] stroke-[2.2]" />
                  )}
                </motion.button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
