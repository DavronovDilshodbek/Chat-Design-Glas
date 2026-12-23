import { useEffect, useState, type ReactNode } from 'react';
import {
  Archive,
  ArchiveRestore,
  Bell,
  BellOff,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Eraser,
  List,
  Megaphone,
  MoreVertical,
  Phone,
  PhoneIncoming,
  Pin,
  Search,
  ShieldCheck,
  Timer,
  Trash2,
  User,
  Users,
  Video,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type {
  ActivityStatus,
  Conversation,
  Message,
  ScheduledCallEvent,
} from '../types/messenger';
import { formatScheduledDateTime } from '../utils/messengerLogic';
import { Avatar } from './Avatar';

interface ConversationHeaderProps {
  conversation: Conversation;
  activityStatus: ActivityStatus;
  pinnedMessages: Message[];
  scheduledCalls?: ScheduledCallEvent[];
  miniPlayerSlot?: ReactNode;
  isInChatSearchOpen: boolean;
  inChatSearchQuery: string;
  inChatMatches: Message[];
  activeMatchIndex: number;
  onBack: () => void;
  onToggleInspector: () => void;
  onToggleInChatSearch: () => void;
  onInChatSearchChange: (q: string) => void;
  onStepInChatMatch: (delta: 1 | -1) => void;
  onStartCall: (mode: 'audio' | 'video') => void;
  onSimulateIncomingCall: (mode: 'audio' | 'video') => void;
  onOpenScheduleCall?: () => void;
  onToggleCallReminder?: (callId: string) => void;
  onCycleAutoDelete: () => void;
  onTogglePinChat: () => void;
  onToggleMuteChat: () => void;
  onToggleArchiveChat: () => void;
  onEnterSelectionMode: () => void;
  onClearChat: () => void;
  onDeleteChat: () => void;
  onJumpToMessage: (messageId: string) => void;
  onUnpinMessage: (messageId: string) => void;
  onOpenPinnedModal: () => void;
}

function formatAutoDeleteLabel(seconds?: number): string {
  if (!seconds || seconds <= 0) return 'Off';
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${Math.round(seconds / 3600)}h`;
}

export function ConversationHeader({
  conversation,
  activityStatus,
  pinnedMessages,
  scheduledCalls = [],
  miniPlayerSlot,
  isInChatSearchOpen,
  inChatSearchQuery,
  inChatMatches,
  activeMatchIndex,
  onBack,
  onToggleInspector,
  onToggleInChatSearch,
  onInChatSearchChange,
  onStepInChatMatch,
  onStartCall,
  onSimulateIncomingCall,
  onOpenScheduleCall,
  onToggleCallReminder,
  onCycleAutoDelete,
  onTogglePinChat,
  onToggleMuteChat,
  onToggleArchiveChat,
  onEnterSelectionMode,
  onClearChat,
  onDeleteChat,
  onJumpToMessage,
  onUnpinMessage,
  onOpenPinnedModal,
}: ConversationHeaderProps) {
  const { participant } = conversation;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [pinnedCycleIdx, setPinnedCycleIdx] = useState(0);

  const isGroup = conversation.kind === 'group';
  const isChannel = conversation.kind === 'channel';

  useEffect(() => {
    if (!isMenuOpen) return;
    const close = () => setIsMenuOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [isMenuOpen]);

  const activePinned =
    pinnedMessages.length > 0
      ? pinnedMessages[pinnedCycleIdx % pinnedMessages.length]
      : null;

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 px-2 pt-2 sm:px-3 sm:pt-3 md:px-5 md:pt-4">
      <div className="pointer-events-auto lg-floating-header relative z-30 mx-auto rounded-[22px] sm:rounded-[24px] px-2.5 py-2 sm:px-3 sm:py-2.5 md:px-4">
        <div className="flex items-center justify-between gap-1.5 sm:gap-3">
          {/* Left: Back (Mobile) + Participant / Group / Channel Identity */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5 md:gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to conversations"
              className="lg-crystal-control flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-700 transition-transform active:scale-95 dark:text-zinc-200 md:hidden"
            >
              <ChevronLeft className="h-[18px] w-[18px] sm:h-5 sm:w-5 stroke-[1.8]" />
            </button>

            <button
              type="button"
              onClick={onToggleInspector}
              aria-label={`Inspect profile for ${participant.name}`}
              className="flex min-w-0 items-center gap-2 sm:gap-3 rounded-2xl py-0.5 pr-1 sm:pr-2 text-left transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-zinc-900/50 dark:focus-visible:outline-white/70"
            >
              <Avatar
                name={participant.name}
                initials={participant.initials}
                size="sm"
                presence={participant.presence}
                showPresence={!isGroup && !isChannel}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {isGroup && (
                    <Users className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-300" />
                  )}
                  {isChannel && (
                    <Megaphone className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-300" />
                  )}
                  <h2 className="truncate font-display text-[14px] sm:text-[15px] font-semibold tracking-[-0.015em] text-zinc-900 dark:text-white">
                    {participant.name}
                  </h2>
                </div>
                <p className="truncate text-[11px] sm:text-xs text-zinc-600 dark:text-zinc-400">
                  {activityStatus ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-zinc-900 dark:text-zinc-200">
                      <span>
                        {activityStatus === 'recording'
                          ? 'recording voice note'
                          : activityStatus === 'uploading'
                            ? 'uploading file'
                            : 'typing'}
                      </span>
                      <span aria-hidden="true" className="inline-flex items-center gap-0.5">
                        <span className="vesper-typing-dot h-1 w-1 rounded-full bg-current" />
                        <span className="vesper-typing-dot h-1 w-1 rounded-full bg-current [animation-delay:0.15s]" />
                        <span className="vesper-typing-dot h-1 w-1 rounded-full bg-current [animation-delay:0.3s]" />
                      </span>
                    </span>
                  ) : conversation.isBlocked ? (
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      Blocked contact
                    </span>
                  ) : (
                    <span>
                      {participant.lastSeenLabel}
                      {!isGroup && !isChannel && (
                        <span className="hidden sm:inline"> · {participant.role}</span>
                      )}
                      {conversation.autoDeleteSeconds ? (
                        <span className="ml-1.5 font-medium text-zinc-700 dark:text-zinc-300">
                          · Auto-delete {formatAutoDeleteLabel(conversation.autoDeleteSeconds)}
                        </span>
                      ) : null}
                    </span>
                  )}
                </p>
              </div>
            </button>
          </div>

          {/* Right: Inline Search Toggle, Calls & 3-Dots Liquid Glass Menu */}
          <div className="relative flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={onToggleInChatSearch}
              aria-label="Search within this conversation"
              aria-expanded={isInChatSearchOpen}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-all active:scale-95 ${
                isInChatSearchOpen
                  ? 'lg-crystal-control-active'
                  : 'lg-crystal-control text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              <Search className="h-[17px] w-[17px] stroke-[1.7]" />
            </button>

            {!isChannel && (
              <>
                <button
                  type="button"
                  onClick={() => onStartCall('audio')}
                  aria-label={`Start audio call with ${participant.name}`}
                  className="lg-crystal-control flex h-10 w-10 items-center justify-center rounded-full text-zinc-700 transition-all hover:text-zinc-950 active:scale-95 dark:text-zinc-300 dark:hover:text-white"
                >
                  <Phone className="h-[17px] w-[17px] stroke-[1.6]" />
                </button>

                <button
                  type="button"
                  onClick={() => onStartCall('video')}
                  aria-label={`Start video call with ${participant.name}`}
                  className="lg-crystal-control hidden sm:flex h-10 w-10 items-center justify-center rounded-full text-zinc-700 transition-all hover:text-zinc-950 active:scale-95 dark:text-zinc-300 dark:hover:text-white"
                >
                  <Video className="h-[17px] w-[17px] stroke-[1.6]" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMenuOpen((o) => !o);
              }}
              aria-label="Chat options menu"
              aria-expanded={isMenuOpen}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition-all active:scale-95 ${
                isMenuOpen
                  ? 'lg-crystal-control-active'
                  : 'lg-crystal-control text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
              }`}
            >
              <MoreVertical className="h-[17px] w-[17px] stroke-[1.7]" />
            </button>

            {/* Floating 3-Dots Chat Menu */}
            <AnimatePresence>
              {isMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: -6 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                  onClick={(e) => e.stopPropagation()}
                  role="menu"
                  aria-label="Conversation options"
                  className="lg-popover absolute right-0 top-12 z-40 w-60 max-w-[calc(100vw-1.5rem)] rounded-[22px] p-1.5"
                >
                  {!isChannel && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onStartCall('video');
                        setIsMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white sm:hidden"
                    >
                      <Video className="h-3.5 w-3.5 stroke-[1.7]" />
                      <span>Start video call</span>
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onToggleInspector();
                      setIsMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    {isGroup || isChannel ? (
                      <ShieldCheck className="h-3.5 w-3.5 stroke-[1.7]" />
                    ) : (
                      <User className="h-3.5 w-3.5 stroke-[1.7]" />
                    )}
                    <span>
                      {isGroup
                        ? 'Group info & admins'
                        : isChannel
                          ? 'Channel info & admins'
                          : 'View profile'}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      if (!isInChatSearchOpen) onToggleInChatSearch();
                      setIsMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <Search className="h-3.5 w-3.5 stroke-[1.7]" />
                    <span>Search in chat</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onTogglePinChat();
                      setIsMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <Pin className="h-3.5 w-3.5 stroke-[1.7]" />
                    <span>{conversation.isPinned ? 'Unpin chat' : 'Pin chat'}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onToggleMuteChat();
                      setIsMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    {conversation.isMuted ? (
                      <Bell className="h-3.5 w-3.5 stroke-[1.7]" />
                    ) : (
                      <BellOff className="h-3.5 w-3.5 stroke-[1.7]" />
                    )}
                    <span>{conversation.isMuted ? 'Unmute alerts' : 'Mute alerts'}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onToggleArchiveChat();
                      setIsMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    {conversation.isArchived ? (
                      <ArchiveRestore className="h-3.5 w-3.5 stroke-[1.7]" />
                    ) : (
                      <Archive className="h-3.5 w-3.5 stroke-[1.7]" />
                    )}
                    <span>
                      {conversation.isArchived ? 'Unarchive chat' : 'Archive chat'}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onEnterSelectionMode();
                      setIsMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.7]" />
                    <span>Select messages</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onCycleAutoDelete();
                      setIsMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                  >
                    <span className="flex items-center gap-2.5">
                      <Timer className="h-3.5 w-3.5 stroke-[1.7]" />
                      <span>Auto-delete timer</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-zinc-500 dark:text-zinc-400">
                      {formatAutoDeleteLabel(conversation.autoDeleteSeconds)}
                    </span>
                  </button>

                  {!isChannel && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSimulateIncomingCall('audio');
                          setIsMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                      >
                        <PhoneIncoming className="h-3.5 w-3.5 stroke-[1.7]" />
                        <span>Simulate incoming call</span>
                      </button>

                      {onOpenScheduleCall && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onOpenScheduleCall();
                            setIsMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <CalendarClock className="h-3.5 w-3.5 stroke-[1.7]" />
                          <span>Schedule voice/video call</span>
                        </button>
                      )}
                    </>
                  )}

                  <div
                    aria-hidden="true"
                    className="my-1 h-px bg-black/[0.07] dark:bg-white/10"
                  />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onClearChat();
                      setIsMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
                  >
                    <Eraser className="h-3.5 w-3.5 stroke-[1.7]" />
                    <span>Clear chat history...</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onDeleteChat();
                      setIsMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-black/[0.08] dark:text-white dark:hover:bg-white/14"
                  >
                    <Trash2 className="h-3.5 w-3.5 stroke-[1.8]" />
                    <span>Delete chat...</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Restored Expandable Inline In-Chat Search Bar right inside the Floating Header */}
        <AnimatePresence>
          {isInChatSearchOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-white/75 bg-white/65 px-3 py-1.5 backdrop-blur-xl dark:border-white/12 dark:bg-black/45">
                <Search className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-400" />
                <input
                  type="text"
                  value={inChatSearchQuery}
                  onChange={(e) => onInChatSearchChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && inChatMatches.length > 0) {
                      e.preventDefault();
                      onStepInChatMatch(e.shiftKey ? -1 : 1);
                    }
                  }}
                  placeholder={`Find in ${participant.name}...`}
                  aria-label="Find in conversation"
                  autoFocus
                  className="w-full bg-transparent text-[16px] sm:text-xs text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:text-white dark:placeholder:text-zinc-500"
                />
                {inChatSearchQuery.trim() && (
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="font-mono-tabular px-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                      {inChatMatches.length > 0
                        ? `${activeMatchIndex + 1}/${inChatMatches.length}`
                        : '0/0'}
                    </span>
                    <button
                      type="button"
                      disabled={inChatMatches.length === 0}
                      onClick={() => onStepInChatMatch(-1)}
                      aria-label="Previous match"
                      className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-600 hover:bg-black/10 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-white/10"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={inChatMatches.length === 0}
                      onClick={() => onStepInChatMatch(1)}
                      aria-label="Next match"
                      className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-600 hover:bg-black/10 disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-white/10"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onToggleInChatSearch}
                  aria-label="Close conversation search"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-zinc-600 hover:bg-black/10 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Floating Pinned Message Bar */}
      <AnimatePresence>
        {activePinned && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="pointer-events-auto lg-floating-header relative z-10 mx-auto mt-1.5 sm:mt-2 flex items-center justify-between gap-2 rounded-2xl px-3 py-1.5 sm:px-3.5 sm:py-2 transition-transform hover:brightness-[1.03]"
          >
            <button
              type="button"
              onClick={() => {
                onJumpToMessage(activePinned.id);
                if (pinnedMessages.length > 1) {
                  setPinnedCycleIdx((i) => i + 1);
                }
              }}
              className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5 text-left transition-transform active:scale-[0.99]"
            >
              <Pin className="h-3.5 w-3.5 shrink-0 text-zinc-700 dark:text-zinc-300 stroke-[1.8]" />
              <div className="min-w-0 flex-1">
                <div className="text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-[0.04em] text-zinc-600 dark:text-zinc-400">
                  Pinned
                  {pinnedMessages.length > 1
                    ? ` (${(pinnedCycleIdx % pinnedMessages.length) + 1}/${pinnedMessages.length})`
                    : ''}
                </div>
                <div className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                  {activePinned.text || activePinned.attachment?.title || 'Attachment'}
                </div>
              </div>
            </button>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={onOpenPinnedModal}
                aria-label="View all pinned messages"
                title="View all pinned messages"
                className="lg-crystal-control inline-flex items-center gap-1 rounded-full px-2 sm:px-2.5 py-1 text-[10.5px] font-semibold text-zinc-800 dark:text-zinc-100"
              >
                <List className="h-3 w-3" />
                <span>{pinnedMessages.length}</span>
              </button>
              <button
                type="button"
                onClick={() => onUnpinMessage(activePinned.id)}
                aria-label="Unpin message"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-black/[0.06] hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scheduled Call / Voice Event Bar */}
      <AnimatePresence>
        {scheduledCalls.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="pointer-events-auto lg-floating-header relative z-10 mx-auto mt-2 flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-zinc-800 dark:text-zinc-200" />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                  {scheduledCalls[0].title}
                </div>
                <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                  {scheduledCalls[0].mode.toUpperCase()} · {formatScheduledDateTime(scheduledCalls[0].startsAt)}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {onToggleCallReminder && (
                <button
                  type="button"
                  onClick={() => onToggleCallReminder(scheduledCalls[0].id)}
                  className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
                    scheduledCalls[0].reminderSet
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                      : 'lg-crystal-control text-zinc-800 dark:text-zinc-200'
                  }`}
                >
                  {scheduledCalls[0].reminderSet ? 'Reminded ✓' : 'Remind Me'}
                </button>
              )}
              <button
                type="button"
                onClick={() => onStartCall(scheduledCalls[0].mode)}
                className="rounded-full bg-zinc-900 px-3 py-1 text-[10.5px] font-semibold text-white dark:bg-white dark:text-black"
              >
                Join
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Audio PiP Mini Player Slot */}
      {miniPlayerSlot}
    </header>
  );
}
