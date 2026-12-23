import { useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BellOff,
  CheckCheck,
  CheckCircle2,
  Circle,
  Eraser,
  ListChecks,
  Megaphone,
  MessageSquarePlus,
  Moon,
  MoreHorizontal,
  Pin,
  Plus,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type {
  ActivityStatus,
  Conversation,
  DensityMode,
  FilterTab,
  ThemeMode,
  UserProfile,
} from '../types/messenger';
import { formatConversationTimestamp } from '../utils/messengerLogic';
import { Avatar } from './Avatar';

interface SidebarProps {
  currentUser: UserProfile;
  conversations: Conversation[];
  activeConvId: string | null;
  filterTab: FilterTab;
  activityByConv: Record<string, ActivityStatus>;
  densityMode: DensityMode;
  unreadTotal: number;
  archivedCount: number;
  onFilterChange: (tab: FilterTab) => void;
  onSelectConversation: (convId: string) => void;
  onTogglePin: (convId: string) => void;
  onToggleMute: (convId: string) => void;
  onToggleUnread: (convId: string) => void;
  onToggleArchive: (convId: string) => void;
  onClearChat: (convId: string) => void;
  onBulkMarkRead: (convIds: string[]) => void;
  onBulkArchive: (convIds: string[]) => void;
  onBulkMute: (convIds: string[]) => void;
  onOpenNewPrivateChat: () => void;
  onOpenCreateEntity: (kind: 'group' | 'channel') => void;
  onOpenSearchWindow: () => void;
  onOpenEnvironmentSettings: () => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
}

export function Sidebar({
  currentUser,
  conversations,
  activeConvId,
  filterTab,
  activityByConv,
  densityMode,
  unreadTotal,
  archivedCount,
  onFilterChange,
  onSelectConversation,
  onTogglePin,
  onToggleMute,
  onToggleUnread,
  onToggleArchive,
  onClearChat,
  onBulkMarkRead,
  onBulkArchive,
  onBulkMute,
  onOpenNewPrivateChat,
  onOpenCreateEntity,
  onOpenSearchWindow,
  onOpenEnvironmentSettings,
  themeMode,
  onToggleTheme,
}: SidebarProps) {
  const [openMenuConvId, setOpenMenuConvId] = useState<string | null>(null);
  const [isFabMenuOpen, setIsFabMenuOpen] = useState(false);
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [selectedConvIds, setSelectedConvIds] = useState<string[]>([]);

  useEffect(() => {
    if (!openMenuConvId && !isFabMenuOpen) return;
    const close = () => {
      setOpenMenuConvId(null);
      setIsFabMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [openMenuConvId, isFabMenuOpen]);

  const filterTabs: { id: FilterTab; label: string; count?: number }[] = [
    { id: 'all', label: 'All' },
    { id: 'unread', label: 'Unread', count: unreadTotal > 0 ? unreadTotal : undefined },
    { id: 'personal', label: 'Personal' },
    { id: 'work', label: 'Work' },
    { id: 'channels', label: 'Channels' },
    { id: 'pinned', label: 'Pinned' },
    {
      id: 'archived',
      label: 'Archived',
      count: archivedCount > 0 ? archivedCount : undefined,
    },
  ];

  const isCompact = densityMode === 'compact';

  return (
    <aside
      aria-label="Conversations"
      className="lg-surface-shell relative flex h-full w-full flex-col overflow-hidden rounded-[24px] md:rounded-[28px]"
    >
      {/* Floating Translucent Navigation Header */}
      <div className="relative z-20 px-3 pt-3 pb-2 sm:px-4 sm:pt-4 sm:pb-2.5">
        <div className="lg-floating-header rounded-[22px] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenEnvironmentSettings}
            aria-label="Open profile, theme, and glass settings"
            className="flex min-w-0 items-center gap-2.5 rounded-full py-0.5 pr-2 text-left transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-zinc-900/50 dark:focus-visible:outline-white/70"
          >
            <Avatar
              name={currentUser.name}
              initials={currentUser.initials}
              size="sm"
              presence={currentUser.presence}
              showPresence={false}
            />
            <div className="min-w-0">
              <h1 className="truncate font-display text-[17px] font-semibold tracking-[-0.02em] text-zinc-900 dark:text-white leading-tight">
                Messages
              </h1>
            </div>
          </button>

          {/* Quick Theme Polarity + Bulk Select + Search Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsBulkMode((b) => !b);
                setSelectedConvIds([]);
              }}
              aria-label={isBulkMode ? 'Exit bulk chat selection' : 'Select multiple chats'}
              title="Bulk chat actions"
              className={`flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full transition-all active:scale-95 ${
                isBulkMode
                  ? 'lg-crystal-control-active'
                  : 'lg-crystal-control text-zinc-800 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white'
              }`}
            >
              <ListChecks className="h-[17px] w-[17px] sm:h-[16px] sm:w-[16px] stroke-[1.8]" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                themeMode === 'dark'
                  ? 'Switch to Crystal Light theme'
                  : 'Switch to Obsidian Dark theme'
              }
              title={themeMode === 'dark' ? 'Crystal Light' : 'Obsidian Dark'}
              className="lg-crystal-control flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full text-zinc-800 transition-all hover:text-zinc-950 active:scale-95 dark:text-zinc-200 dark:hover:text-white"
            >
              {themeMode === 'dark' ? (
                <Sun className="h-[17px] w-[17px] sm:h-[16px] sm:w-[16px] stroke-[1.8]" />
              ) : (
                <Moon className="h-[17px] w-[17px] sm:h-[16px] sm:w-[16px] stroke-[1.8]" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSearchWindow}
              aria-label="Search messages, chats, and media"
              title="Search"
              className="lg-crystal-control flex h-10 w-10 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full text-zinc-800 transition-all hover:text-zinc-950 active:scale-95 dark:text-zinc-200 dark:hover:text-white"
            >
              <Search className="h-[17px] w-[17px] sm:h-[16px] sm:w-[16px] stroke-[1.8]" />
            </button>
          </div>
        </div>

        {/* Scrollable Chat Folders Bar (All / Unread / Personal / Work / Channels / Pinned / Archived) */}
        <div
          role="tablist"
          aria-label="Chat folders"
          className="no-scrollbar mt-3 flex items-center gap-0.5 overflow-x-auto rounded-2xl border border-white/85 bg-white/72 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_14px_-6px_rgba(15,23,42,0.12)] backdrop-blur-xl [mask-image:linear-gradient(to_right,black_calc(100%-16px),transparent)] sm:[mask-image:none] dark:border-white/12 dark:bg-black/38 dark:shadow-[inset_0_1px_4px_rgba(0,0,0,0.6)]"
        >
          {filterTabs.map((tab) => {
            const isActive = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onFilterChange(tab.id)}
                className="relative h-8 sm:h-7 shrink-0 rounded-xl px-2 sm:px-[7px] text-[11px] font-medium tracking-[-0.01em] whitespace-nowrap transition-transform active:scale-95"
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-filter-indicator"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 z-0 rounded-xl border border-white bg-white/96 shadow-[0_2px_10px_rgba(15,23,42,0.12)] dark:border-white/25 dark:bg-white/[0.16] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_8px_rgba(0,0,0,0.45)]"
                  />
                )}
                <span
                  className={`relative z-10 inline-flex items-center gap-1 tabular-nums ${
                    isActive
                      ? 'font-semibold text-zinc-950 dark:text-white'
                      : 'text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9.5px] font-semibold ${
                        isActive
                          ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                          : 'bg-zinc-900/12 text-zinc-800 dark:bg-white/14 dark:text-zinc-200'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Bulk Chat Selection Action Bar */}
        {isBulkMode && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-white/75 bg-white/60 px-2.5 py-2 text-[11px] backdrop-blur-md dark:border-white/14 dark:bg-black/45">
            <span className="font-semibold text-zinc-800 dark:text-zinc-100">
              {selectedConvIds.length} selected
            </span>
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const targets =
                    selectedConvIds.length > 0
                      ? selectedConvIds
                      : conversations.map((c) => c.id);
                  onBulkMarkRead(targets);
                  setIsBulkMode(false);
                  setSelectedConvIds([]);
                }}
                className="rounded-full bg-zinc-900 px-2.5 py-1 font-semibold text-white dark:bg-white dark:text-black"
              >
                {selectedConvIds.length > 0 ? 'Read' : 'Read All'}
              </button>
              <button
                type="button"
                disabled={selectedConvIds.length === 0}
                onClick={() => {
                  onBulkMute(selectedConvIds);
                  setIsBulkMode(false);
                  setSelectedConvIds([]);
                }}
                className="lg-crystal-control rounded-full px-2.5 py-1 font-medium text-zinc-800 disabled:opacity-40 dark:text-zinc-200"
              >
                Mute
              </button>
              <button
                type="button"
                disabled={selectedConvIds.length === 0}
                onClick={() => {
                  onBulkArchive(selectedConvIds);
                  setIsBulkMode(false);
                  setSelectedConvIds([]);
                }}
                className="lg-crystal-control rounded-full px-2.5 py-1 font-medium text-zinc-800 disabled:opacity-40 dark:text-zinc-200"
              >
                Archive
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsBulkMode(false);
                  setSelectedConvIds([]);
                }}
                aria-label="Cancel bulk select"
                className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-500 hover:text-zinc-900 dark:text-zinc-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Scrollable Conversation List */}
      <div className="lg-scroll flex-1 overflow-y-auto px-2.5 pb-24 pt-1">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="lg-crystal-control mb-3 flex h-12 w-12 items-center justify-center rounded-2xl text-zinc-500 dark:text-zinc-400">
              <Search className="h-5 w-5 stroke-[1.5]" />
            </div>
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              No conversations here
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {filterTab === 'archived'
                ? 'Archived threads will appear here.'
                : 'Use + below to start a chat, group, or channel.'}
            </p>
            {filterTab !== 'all' && (
              <button
                type="button"
                onClick={() => onFilterChange('all')}
                className="lg-crystal-control mt-4 rounded-xl px-4 py-2 text-xs font-medium text-zinc-900 transition-transform active:scale-95 dark:text-white"
              >
                Show all messages
              </button>
            )}
          </div>
        ) : (
          <ul className={isCompact ? 'space-y-1' : 'space-y-1.5'}>
            {conversations.map((conv, index) => {
              const isSelected = conv.id === activeConvId;
              const isBulkChecked = selectedConvIds.includes(conv.id);
              const act = activityByConv[conv.id] ?? null;
              const menuOpen = openMenuConvId === conv.id;
              const isGroup = conv.kind === 'group';
              const isChannel = conv.kind === 'channel';
              const activityLabel =
                act === 'recording'
                  ? 'recording voice...'
                  : act === 'uploading'
                    ? 'uploading file...'
                    : act === 'typing'
                      ? 'typing...'
                      : null;

              return (
                <li key={conv.id} className="group relative">
                  <div
                    className={`relative rounded-[20px] transition-all duration-200 ${
                      isSelected && !isBulkMode
                        ? 'lg-row-active'
                        : isBulkChecked
                          ? 'lg-row-active'
                          : 'border border-white/80 bg-white/76 backdrop-blur-md shadow-[0_2px_12px_rgba(15,23,42,0.07)] hover:-translate-y-[0.5px] hover:border-white hover:bg-white/90 hover:shadow-[0_10px_22px_-8px_rgba(15,23,42,0.16)] dark:border-white/[0.07] dark:bg-black/32 dark:shadow-none dark:hover:border-white/[0.16] dark:hover:bg-black/52'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isBulkMode) {
                          setSelectedConvIds((prev) =>
                            prev.includes(conv.id)
                              ? prev.filter((x) => x !== conv.id)
                              : [...prev, conv.id]
                          );
                          return;
                        }
                        setOpenMenuConvId(null);
                        onSelectConversation(conv.id);
                      }}
                      aria-label={`Open conversation with ${conv.participant.name}`}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`flex w-full items-center gap-3 rounded-[20px] text-left transition-transform duration-150 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-zinc-900/50 dark:focus-visible:outline-white/70 ${
                        isCompact ? 'px-2.5 py-2 pr-10' : 'px-3 py-3 pr-11'
                      }`}
                    >
                      {isBulkMode && (
                        <span className="shrink-0 text-zinc-800 dark:text-white">
                          {isBulkChecked ? (
                            <CheckCircle2 className="h-4.5 w-4.5 fill-zinc-900 text-white dark:fill-white dark:text-black" />
                          ) : (
                            <Circle className="h-4.5 w-4.5 opacity-45" />
                          )}
                        </span>
                      )}

                      <Avatar
                        name={conv.participant.name}
                        initials={conv.participant.initials}
                        size={isCompact ? 'sm' : 'md'}
                        presence={conv.participant.presence}
                        showPresence={!isGroup && !isChannel}
                        variantIndex={index}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            {isGroup && (
                              <Users
                                aria-label="Group"
                                className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-300 stroke-[1.8]"
                              />
                            )}
                            {isChannel && (
                              <Megaphone
                                aria-label="Channel"
                                className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-300 stroke-[1.8]"
                              />
                            )}
                            <span
                              className={`truncate font-display font-semibold tracking-[-0.015em] text-zinc-900 dark:text-white ${
                                isCompact ? 'text-[13.5px]' : 'text-[15px]'
                              }`}
                            >
                              {conv.participant.name}
                            </span>
                            {conv.isPinned && (
                              <Pin
                                aria-label="Pinned"
                                className="h-3 w-3 shrink-0 text-zinc-500 dark:text-zinc-400 stroke-[1.8]"
                              />
                            )}
                            {conv.isMuted && (
                              <BellOff
                                aria-label="Muted"
                                className="h-3 w-3 shrink-0 text-zinc-600 dark:text-zinc-500 stroke-[1.8]"
                              />
                            )}
                          </div>
                          <span className="font-mono-tabular shrink-0 text-[11px] text-zinc-600 dark:text-zinc-400">
                            {formatConversationTimestamp(conv.lastMessageTime)}
                          </span>
                        </div>

                        <div
                          className={`flex items-center justify-between gap-2 ${
                            isCompact ? 'mt-0.5' : 'mt-1'
                          }`}
                        >
                          <p
                            className={`truncate leading-snug ${
                              isCompact ? 'text-[12px]' : 'text-[13px]'
                            } ${
                              activityLabel
                                ? 'italic font-medium text-zinc-900 dark:text-zinc-100'
                                : conv.unreadCount > 0
                                  ? 'font-medium text-zinc-950 dark:text-zinc-200'
                                  : 'text-zinc-700 dark:text-zinc-400'
                            }`}
                          >
                            {activityLabel ? (
                              <span className="inline-flex items-center gap-1.5">
                                <span>{activityLabel}</span>
                                <span aria-hidden="true" className="inline-flex items-center gap-0.5">
                                  <span className="vesper-typing-dot h-1 w-1 rounded-full bg-current" />
                                  <span className="vesper-typing-dot h-1 w-1 rounded-full bg-current [animation-delay:0.15s]" />
                                  <span className="vesper-typing-dot h-1 w-1 rounded-full bg-current [animation-delay:0.3s]" />
                                </span>
                              </span>
                            ) : conv.draft ? (
                              `Draft: ${conv.draft}`
                            ) : (
                              conv.lastMessagePreview
                            )}
                          </p>

                          {conv.unreadCount > 0 && (
                            <motion.span
                              key={conv.unreadCount}
                              initial={{ scale: 0.78 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                              aria-label={`${conv.unreadCount} unread messages`}
                              className="tabular-nums shrink-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-zinc-900 px-1.5 text-[11px] font-semibold text-white shadow-sm dark:bg-white dark:text-black dark:shadow-[0_0_12px_rgba(255,255,255,0.35)]"
                            >
                              {conv.unreadCount}
                            </motion.span>
                          )}
                        </div>
                      </div>
                    </button>

                    {/* Sibling Quick-Action Menu Button — Always reachable on Touch, hover-reveal on Desktop */}
                    <button
                      type="button"
                      aria-label={`Conversation options for ${conv.participant.name}`}
                      aria-expanded={menuOpen}
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsFabMenuOpen(false);
                        setOpenMenuConvId(menuOpen ? null : conv.id);
                      }}
                      className={`absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full text-zinc-600 transition-all hover:bg-black/10 hover:text-zinc-950 focus-visible:opacity-100 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white ${
                        menuOpen
                          ? 'opacity-100 bg-black/10 text-zinc-950 dark:bg-white/12 dark:text-white'
                          : 'opacity-80 md:opacity-0 md:group-hover:opacity-100'
                      }`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Subtle hairline separator between non-selected rows */}
                  {!isSelected && index < conversations.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="mx-4 ml-[68px] h-px bg-black/[0.06] dark:bg-white/[0.05]"
                    />
                  )}

                  {/* Contextual Glass Popover */}
                  <AnimatePresence>
                    {menuOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.94, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: -4 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        onClick={(e) => e.stopPropagation()}
                        className="lg-popover absolute right-3 top-12 z-30 w-48 rounded-2xl p-1.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onTogglePin(conv.id);
                            setOpenMenuConvId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Pin className="h-3.5 w-3.5" />
                          <span>{conv.isPinned ? 'Unpin chat' : 'Pin chat'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onToggleUnread(conv.id);
                            setOpenMenuConvId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          <span>{conv.unreadCount > 0 ? 'Mark as read' : 'Mark as unread'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onToggleMute(conv.id);
                            setOpenMenuConvId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <BellOff className="h-3.5 w-3.5" />
                          <span>{conv.isMuted ? 'Unmute alerts' : 'Mute alerts'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onToggleArchive(conv.id);
                            setOpenMenuConvId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          {conv.isArchived ? (
                            <ArchiveRestore className="h-3.5 w-3.5" />
                          ) : (
                            <Archive className="h-3.5 w-3.5" />
                          )}
                          <span>{conv.isArchived ? 'Unarchive' : 'Archive'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClearChat(conv.id);
                            setOpenMenuConvId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
                        >
                          <Eraser className="h-3.5 w-3.5" />
                          <span>Clear history...</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Bottom-Right Floating Liquid Glass '+' Create Button & Menu (Telegram style) */}
      <div className="pointer-events-none absolute bottom-5 right-4 sm:bottom-6 sm:right-5 z-30 flex flex-col items-end">
        <AnimatePresence>
          {isFabMenuOpen && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ type: 'spring', stiffness: 450, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              role="menu"
              aria-label="Create new conversation, group, or channel"
              className="pointer-events-auto lg-popover mb-3 w-64 max-w-[calc(100vw-2rem)] rounded-[24px] p-1.5"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsFabMenuOpen(false);
                  onOpenNewPrivateChat();
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <MessageSquarePlus className="h-4 w-4 stroke-[1.7]" />
                </span>
                <div>
                  <div>New Private Chat</div>
                  <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                    Direct monochrome thread
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsFabMenuOpen(false);
                  onOpenCreateEntity('group');
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <Users className="h-4 w-4 stroke-[1.7]" />
                </span>
                <div>
                  <div>New Group</div>
                  <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                    Multi-member & admin roles
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsFabMenuOpen(false);
                  onOpenCreateEntity('channel');
                }}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-xs font-medium text-zinc-900 transition-colors hover:bg-black/[0.06] dark:text-zinc-100 dark:hover:bg-white/10"
              >
                <span className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
                  <Megaphone className="h-4 w-4 stroke-[1.7]" />
                </span>
                <div>
                  <div>New Channel</div>
                  <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                    Broadcast feed & subscribers
                  </div>
                </div>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.93 }}
          onClick={(e) => {
            e.stopPropagation();
            setOpenMenuConvId(null);
            setIsFabMenuOpen((o) => !o);
          }}
          aria-label="Create new chat, group, or channel"
          aria-expanded={isFabMenuOpen}
          className="pointer-events-auto lg-crystal-control flex h-14 w-14 sm:h-13 sm:w-13 items-center justify-center rounded-full text-zinc-900 shadow-[0_14px_32px_-8px_rgba(0,0,0,0.32)] dark:text-white dark:shadow-[0_14px_36px_-8px_rgba(0,0,0,0.85)]"
        >
          <Plus
            className={`h-5 w-5 stroke-[2] transition-transform duration-200 ${
              isFabMenuOpen ? 'rotate-45' : ''
            }`}
          />
        </motion.button>
      </div>
    </aside>
  );
}
