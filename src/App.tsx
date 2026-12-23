/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Bookmark,
  CheckCircle2,
  Copy,
  Forward,
  MessageSquare,
  Pencil,
  Pin,
  PinOff,
  Reply,
  RotateCcw,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CONTEXTUAL_REPLIES,
  CURRENT_USER,
  DARK_NATURE_BACKDROP,
  DIRECTORY_CONTACTS,
  INITIAL_CONVERSATIONS,
  INITIAL_MESSAGES,
  LIGHT_NATURE_BACKDROP,
  QUICK_REACTIONS,
} from './data/seedData';
import type {
  ActivityStatus,
  AdminPermissions,
  CallEventInfo,
  Conversation,
  ConversationKind,
  DensityMode,
  FilterTab,
  MemberRole,
  Message,
  MessageAttachment,
  ReplyReference,
  ScheduledCallEvent,
  ScheduledMessage,
  ThemeMode,
  UploadQueueItem,
  UserProfile,
} from './types/messenger';
import {
  addCallEventMessage,
  addChannelCommentInState,
  addMemberToConversation,
  appendAdminLog,
  approveJoinRequestInState,
  archiveConversationsBatch,
  createGroupOrChannelConversation,
  declineJoinRequestInState,
  deleteMessagesBatch,
  editMessageInState,
  filterAndSortConversations,
  findNearestMatchIndex,
  flushQueuedMessagesInState,
  formatScheduledDateTime,
  forwardMessagesToConversation,
  groupMessagesWithDateSeparators,
  markConversationRead,
  markConversationsReadBatch,
  markViewOnceConsumedInState,
  muteConversationsBatch,
  pruneExpiredMessages,
  removeMemberFromConversation,
  sendMessageToState,
  toggleArchiveConversation,
  toggleMuteConversation,
  togglePinConversation,
  togglePinMessageInState,
  toggleReactionOnMessage,
  toggleUnreadConversation,
  updateGroupMemberPermissions,
  updateGroupMemberRole,
  updateScheduledMessageInState,
  voteOnPollMessage,
} from './utils/messengerLogic';
import { glassAudio } from './utils/audioEngine';
import { Sidebar } from './components/Sidebar';
import { ConversationHeader } from './components/ConversationHeader';
import { CallEventPill, MessageBubble } from './components/MessageBubble';
import { MessageComposer } from './components/MessageComposer';
import { ContactInspectorDrawer } from './components/ContactInspectorDrawer';
import { SearchModal } from './components/SearchModal';
import { CreateEntityModal } from './components/CreateEntityModal';
import {
  ScheduledMessagesModal,
  SchedulePickerModal,
} from './components/ScheduledMessagesModal';
import {
  DeleteConfirmModal,
  ForwardModal,
  GlassCallModal,
  LightboxModal,
  MyProfileSettingsModal,
  NewMessageModal,
} from './components/GlassModals';
import {
  AudioMiniPlayer,
  type ActiveAudioState,
} from './components/AudioMiniPlayer';
import {
  ChannelCommentsModal,
  ChannelStatsModal,
  DocumentViewerModal,
  PhotoEditorModal,
  PinnedMessagesModal,
  ScheduleCallModal,
  VideoPlayerModal,
} from './components/MediaStudioModal';

const STORAGE_KEY = 'vesper_liquid_glass_state_v4';

interface PersistedState {
  currentUser: UserProfile;
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
  activeConvId: string | null;
  backdropBlur: number;
  themeMode: ThemeMode;
  scheduledMessages?: ScheduledMessage[];
  scheduledCalls?: ScheduledCallEvent[];
  doubleTapReaction?: string;
  densityMode?: DensityMode;
}

const DEFAULT_BACKDROP_BLUR = 45;

function clampBackdropBlur(val: unknown): number {
  if (typeof val !== 'number' || Number.isNaN(val)) {
    return DEFAULT_BACKDROP_BLUR;
  }
  return Math.max(0, Math.min(100, Math.round(val)));
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.conversations) &&
        parsed.messagesByConv &&
        typeof parsed.messagesByConv === 'object'
      ) {
        return {
          currentUser: parsed.currentUser ?? CURRENT_USER,
          conversations: parsed.conversations,
          messagesByConv: parsed.messagesByConv,
          activeConvId: parsed.activeConvId ?? parsed.conversations[0]?.id ?? null,
          backdropBlur: clampBackdropBlur(parsed.backdropBlur),
          themeMode: parsed.themeMode === 'light' ? 'light' : 'dark',
          scheduledMessages: Array.isArray(parsed.scheduledMessages)
            ? parsed.scheduledMessages
            : [],
          scheduledCalls: Array.isArray(parsed.scheduledCalls)
            ? parsed.scheduledCalls
            : [],
          doubleTapReaction:
            typeof parsed.doubleTapReaction === 'string' && parsed.doubleTapReaction
              ? parsed.doubleTapReaction
              : '♡',
          densityMode: parsed.densityMode === 'compact' ? 'compact' : 'spacious',
        };
      }
    }
  } catch {
    // Fallback cleanly to seed data
  }
  return {
    currentUser: CURRENT_USER,
    conversations: INITIAL_CONVERSATIONS,
    messagesByConv: INITIAL_MESSAGES,
    activeConvId: INITIAL_CONVERSATIONS[0].id,
    backdropBlur: DEFAULT_BACKDROP_BLUR,
    themeMode: 'dark',
    scheduledMessages: [],
    scheduledCalls: [],
    doubleTapReaction: '♡',
    densityMode: 'spacious',
  };
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());

  const [currentUser, setCurrentUser] = useState<UserProfile>(initial.currentUser);
  const [conversations, setConversations] = useState<Conversation[]>(
    initial.conversations
  );
  const [messagesByConv, setMessagesByConv] = useState<Record<string, Message[]>>(
    initial.messagesByConv
  );
  const [activeConvId, setActiveConvId] = useState<string | null>(
    initial.activeConvId
  );
  const [backdropBlur, setBackdropBlur] = useState<number>(initial.backdropBlur);
  const [themeMode, setThemeMode] = useState<ThemeMode>(initial.themeMode);
  const [doubleTapReaction, setDoubleTapReaction] = useState<string>(
    initial.doubleTapReaction ?? '♡'
  );
  const [densityMode, setDensityMode] = useState<DensityMode>(
    initial.densityMode ?? 'spacious'
  );
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Mobile pane state: false = list view, true = active thread view
  const [mobileThreadOpen, setMobileThreadOpen] = useState<boolean>(false);

  // Sidebar Filters, Telegram-style Global Search Window, and Inline In-Chat Search
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [isGlobalSearchOpen, setIsGlobalSearchOpen] = useState(false);
  const [isInChatSearchOpen, setIsInChatSearchOpen] = useState(false);
  const [inChatSearchQuery, setInChatSearchQuery] = useState('');
  const [inChatMatchIdx, setInChatMatchIdx] = useState(0);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);

  // Composer, Reply, Edit, Selection, Context Menu, Activity, Upload & Audio state
  const [replyTo, setReplyTo] = useState<ReplyReference | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [openContextMenuMsgId, setOpenContextMenuMsgId] = useState<string | null>(
    null
  );
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedMsgIds, setSelectedMsgIds] = useState<string[]>([]);
  const [activityByConv, setActivityByConv] = useState<Record<string, ActivityStatus>>(
    {}
  );
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessage[]>(
    () => initial.scheduledMessages ?? []
  );
  const [scheduledCalls, setScheduledCalls] = useState<ScheduledCallEvent[]>(
    () => initial.scheduledCalls ?? []
  );
  const [scheduleDraftRequest, setScheduleDraftRequest] = useState<{
    text: string;
    attachment?: MessageAttachment;
    onScheduledClear?: () => void;
  } | null>(null);
  const [isScheduledWindowOpen, setIsScheduledWindowOpen] = useState(false);
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const [visibleDateLabel, setVisibleDateLabel] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [undoDelete, setUndoDelete] = useState<{
    convId: string;
    prevMessages: Message[];
    prevConv: Conversation;
    label: string;
  } | null>(null);
  const [sessionUnreadCount, setSessionUnreadCount] = useState<number>(() => {
    const c = initial.conversations.find((item) => item.id === initial.activeConvId);
    return c?.unreadCount ?? 0;
  });

  // Upload Queue, Slow Mode & Drag-Drop state
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [slowModeCooldownUntil, setSlowModeCooldownUntil] = useState<
    Record<string, number>
  >({});
  const [slowModeTick, setSlowModeTick] = useState(() => Date.now());

  // Global Audio Mini Player state
  const [audioPlayback, setAudioPlayback] = useState<ActiveAudioState | null>(null);

  // Inspector & Modals
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isNewMessageOpen, setIsNewMessageOpen] = useState(false);
  const [createEntityKind, setCreateEntityKind] = useState<
    Extract<ConversationKind, 'group' | 'channel'> | null
  >(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState<{
    url: string;
    title?: string;
    viewOnceMessageId?: string;
  } | null>(null);
  const [photoEditorDraft, setPhotoEditorDraft] = useState<{
    url: string;
    name: string;
  } | null>(null);
  const [activeDocViewer, setActiveDocViewer] = useState<MessageAttachment | null>(
    null
  );
  const [activeVideoModal, setActiveVideoModal] = useState<MessageAttachment | null>(
    null
  );
  const [channelCommentsMsgId, setChannelCommentsMsgId] = useState<string | null>(
    null
  );
  const [channelStatsMsgId, setChannelStatsMsgId] = useState<string | null>(null);
  const [isPinnedModalOpen, setIsPinnedModalOpen] = useState(false);
  const [isScheduleCallOpen, setIsScheduleCallOpen] = useState(false);
  const [activeCall, setActiveCall] = useState<{
    convId: string;
    participant: UserProfile;
    mode: 'audio' | 'video';
    direction: 'outgoing' | 'incoming';
  } | null>(null);
  const [forwardMessagesList, setForwardMessagesList] = useState<Message[] | null>(
    null
  );
  const [deleteDialog, setDeleteDialog] = useState<{
    mode: 'delete-messages' | 'clear-chat' | 'delete-chat';
    convId: string;
    messageIds?: string[];
  } | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const threadContentRef = useRef<HTMLDivElement>(null);
  const pinToBottomUntilRef = useRef<number>(Date.now() + 900);
  const replyCountRef = useRef<Record<string, number>>({});
  const toastTimerRef = useRef<number | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const prevScrollMetaRef = useRef<{
    convId: string | null;
    msgCount: number;
    wasTyping: boolean;
  }>({
    convId: null,
    msgCount: 0,
    wasTyping: false,
  });
  const searchScrollModeRef = useRef<'nearest' | 'center'>('nearest');

  const showToast = useCallback((text: string) => {
    setToastMessage(text);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  // Sync Tailwind dark class with themeMode
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [themeMode]);

  // Persist changes to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        currentUser,
        conversations,
        messagesByConv,
        activeConvId,
        backdropBlur,
        themeMode,
        scheduledMessages,
        scheduledCalls,
        doubleTapReaction,
        densityMode,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    currentUser,
    conversations,
    messagesByConv,
    activeConvId,
    backdropBlur,
    themeMode,
    scheduledMessages,
    scheduledCalls,
    doubleTapReaction,
    densityMode,
  ]);

  // Dismiss message context menu on outside click or Escape key
  useEffect(() => {
    if (!openContextMenuMsgId) return;
    const close = () => setOpenContextMenuMsgId(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenContextMenuMsgId(null);
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [openContextMenuMsgId]);

  const visibleConversations = useMemo(
    () =>
      filterAndSortConversations(conversations, '', filterTab, messagesByConv),
    [conversations, filterTab, messagesByConv]
  );

  const unreadTotal = useMemo(
    () =>
      conversations.reduce(
        (sum, c) => sum + (!c.isArchived && c.unreadCount > 0 ? 1 : 0),
        0
      ),
    [conversations]
  );

  const archivedCount = useMemo(
    () => conversations.filter((c) => c.isArchived).length,
    [conversations]
  );

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) ?? null,
    [conversations, activeConvId]
  );

  const activeMessages = useMemo(
    () => (activeConvId ? messagesByConv[activeConvId] ?? [] : []),
    [messagesByConv, activeConvId]
  );

  const pinnedMessages = useMemo(
    () => activeMessages.filter((m) => m.isPinned),
    [activeMessages]
  );

  const renderedMessageItems = useMemo(
    () =>
      groupMessagesWithDateSeparators(
        activeMessages,
        Date.now(),
        sessionUnreadCount
      ),
    [activeMessages, sessionUnreadCount]
  );

  // Inline in-chat search matches
  const inChatMatches = useMemo(() => {
    const q = inChatSearchQuery.trim().toLowerCase();
    if (!isInChatSearchOpen || !q) return [];
    return activeMessages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) ||
        m.attachment?.title?.toLowerCase().includes(q) ||
        m.attachment?.subtitle?.toLowerCase().includes(q) ||
        m.senderName?.toLowerCase().includes(q)
    );
  }, [activeMessages, isInChatSearchOpen, inChatSearchQuery]);

  const clampedInChatMatchIdx =
    inChatMatches.length > 0
      ? Math.min(inChatMatchIdx, inChatMatches.length - 1)
      : 0;

  const activeInChatMatchId =
    inChatMatches.length > 0 ? inChatMatches[clampedInChatMatchIdx]?.id ?? null : null;

  // Pick the match closest to the user's current scroll position when query changes
  useEffect(() => {
    const q = inChatSearchQuery.trim();
    if (!isInChatSearchOpen || !q || inChatMatches.length === 0) {
      setInChatMatchIdx(0);
      return;
    }
    const container = scrollContainerRef.current;
    if (!container) {
      setInChatMatchIdx(0);
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const visibleTop = containerRect.top + 132;
    const visibleBottom = containerRect.bottom - 96;
    const distFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    const focusY =
      container.scrollTop <= 48
        ? visibleTop
        : distFromBottom <= 48
          ? visibleBottom
          : (visibleTop + visibleBottom) / 2;

    const matchCenters = inChatMatches.map((m) => {
      const el = document.getElementById(`msg-${m.id}`);
      if (!el) return focusY;
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    searchScrollModeRef.current = 'nearest';
    setInChatMatchIdx(findNearestMatchIndex(matchCenters, focusY));
  }, [isInChatSearchOpen, inChatSearchQuery, inChatMatches]);

  // Scroll only minimally when active match changes (never drops to bottom on open/close)
  useEffect(() => {
    if (!isInChatSearchOpen || !activeInChatMatchId) return;
    const mode = searchScrollModeRef.current;
    const timer = window.setTimeout(() => {
      const target = document.getElementById(`msg-${activeInChatMatchId}`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: mode });
      }
    }, 50);
    return () => window.clearTimeout(timer);
  }, [isInChatSearchOpen, activeInChatMatchId]);

  // Scroll to bottom ONLY on initial mount, conversation switch, or newly arrived message
  useEffect(() => {
    const el = scrollContainerRef.current;
    const isTypingNow = Boolean(activityByConv[activeConvId ?? '']);
    const prev = prevScrollMetaRef.current;

    const convChanged = prev.convId !== activeConvId;
    const msgAdded = !convChanged && activeMessages.length > prev.msgCount;
    const typingStarted = !convChanged && !prev.wasTyping && isTypingNow;

    prevScrollMetaRef.current = {
      convId: activeConvId,
      msgCount: activeMessages.length,
      wasTyping: isTypingNow,
    };

    if (!el || highlightedMsgId) return;

    if (convChanged) {
      pinToBottomUntilRef.current = Date.now() + 950;
      el.scrollTop = el.scrollHeight;
      window.requestAnimationFrame(() => {
        if (scrollContainerRef.current && Date.now() < pinToBottomUntilRef.current) {
          scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
        }
      });
      setIsScrolledUp(false);
      setVisibleDateLabel(null);
      return;
    }

    if (msgAdded && !isInChatSearchOpen) {
      pinToBottomUntilRef.current = Date.now() + 500;
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      return;
    }

    if (typingStarted && !isInChatSearchOpen) {
      const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (distFromBottom < 220) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      }
    }
  }, [
    activeConvId,
    activeMessages.length,
    activityByConv,
    highlightedMsgId,
    isInChatSearchOpen,
  ]);

  // Keep pinned to bottom when async images or rich attachments settle after chat open
  useEffect(() => {
    const contentEl = threadContentRef.current;
    const scrollEl = scrollContainerRef.current;
    if (!contentEl || !scrollEl) return;

    const observer = new ResizeObserver(() => {
      if (
        Date.now() < pinToBottomUntilRef.current &&
        !highlightedMsgId &&
        !isInChatSearchOpen
      ) {
        scrollEl.scrollTop = scrollEl.scrollHeight;
      }
    });
    observer.observe(contentEl);
    return () => observer.disconnect();
  }, [activeConvId, highlightedMsgId, isInChatSearchOpen]);

  // Global Escape key dismissal for topmost overlay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (openContextMenuMsgId) setOpenContextMenuMsgId(null);
      else if (photoEditorDraft) setPhotoEditorDraft(null);
      else if (activeDocViewer) setActiveDocViewer(null);
      else if (activeVideoModal) setActiveVideoModal(null);
      else if (channelCommentsMsgId) setChannelCommentsMsgId(null);
      else if (channelStatsMsgId) setChannelStatsMsgId(null);
      else if (isPinnedModalOpen) setIsPinnedModalOpen(false);
      else if (isScheduleCallOpen) setIsScheduleCallOpen(false);
      else if (lightboxMedia) {
        if (lightboxMedia.viewOnceMessageId && activeConvId) {
          setMessagesByConv((prev) =>
            markViewOnceConsumedInState(
              prev,
              activeConvId,
              lightboxMedia.viewOnceMessageId!
            )
          );
          showToast('View-Once media cleared');
        }
        setLightboxMedia(null);
      } else if (deleteDialog) setDeleteDialog(null);
      else if (forwardMessagesList) setForwardMessagesList(null);
      else if (isGlobalSearchOpen) setIsGlobalSearchOpen(false);
      else if (createEntityKind) setCreateEntityKind(null);
      else if (activeCall) setActiveCall(null);
      else if (isNewMessageOpen) setIsNewMessageOpen(false);
      else if (isSettingsOpen) setIsSettingsOpen(false);
      else if (isInspectorOpen) setIsInspectorOpen(false);
      else if (isInChatSearchOpen) {
        setIsInChatSearchOpen(false);
        setInChatSearchQuery('');
      } else if (isSelectionMode) {
        setIsSelectionMode(false);
        setSelectedMsgIds([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    openContextMenuMsgId,
    photoEditorDraft,
    activeDocViewer,
    activeVideoModal,
    channelCommentsMsgId,
    channelStatsMsgId,
    isPinnedModalOpen,
    isScheduleCallOpen,
    lightboxMedia,
    activeConvId,
    deleteDialog,
    forwardMessagesList,
    isGlobalSearchOpen,
    createEntityKind,
    activeCall,
    isNewMessageOpen,
    isSettingsOpen,
    isInspectorOpen,
    isInChatSearchOpen,
    isSelectionMode,
    showToast,
  ]);

  // Listen to browser online/offline transitions + auto-flush queued messages
  useEffect(() => {
    const onOnline = () => {
      setIsOffline(false);
      setMessagesByConv((prev) => {
        const res = flushQueuedMessagesInState(prev);
        if (res.changed) {
          showToast('Connection restored · queued messages sent');
        }
        return res.messagesByConv;
      });
    };
    const onOffline = () => {
      setIsOffline(true);
      showToast('Offline mode · messages will queue');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [showToast]);

  const handleSelectConversation = (convId: string) => {
    const targetConv = conversations.find((c) => c.id === convId);
    setSessionUnreadCount(targetConv?.unreadCount ?? 0);
    setActiveConvId(convId);
    setConversations((prev) => markConversationRead(prev, convId));
    setMobileThreadOpen(true);
    setReplyTo(null);
    setEditingMessage(null);
    setOpenContextMenuMsgId(null);
    setIsSelectionMode(false);
    setSelectedMsgIds([]);
    setIsInChatSearchOpen(false);
    setInChatSearchQuery('');
    setInChatMatchIdx(0);
  };

  const handleJumpToMessage = useCallback(
    (convId: string, messageId: string) => {
      const targetConv = conversations.find((c) => c.id === convId);
      if (convId !== activeConvId) {
        setSessionUnreadCount(targetConv?.unreadCount ?? 0);
      }
      setActiveConvId(convId);
      setConversations((prev) => markConversationRead(prev, convId));
      setMobileThreadOpen(true);
      setHighlightedMsgId(messageId);

      window.setTimeout(() => {
        const target = document.getElementById(`msg-${messageId}`);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 120);

      window.setTimeout(() => {
        setHighlightedMsgId((cur) => (cur === messageId ? null : cur));
      }, 2400);
    },
    [conversations, activeConvId]
  );

  const handleStepInChatMatch = (delta: 1 | -1) => {
    if (inChatMatches.length === 0) return;
    searchScrollModeRef.current = 'center';
    setInChatMatchIdx(
      (idx) => (idx + delta + inChatMatches.length) % inChatMatches.length
    );
  };

  const handleDraftChange = (text: string) => {
    if (!activeConvId) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConvId ? { ...c, draft: text } : c))
    );
  };

  const handleComposerRecordingActivity = useCallback(
    (act: ActivityStatus) => {
      if (!activeConvId) return;
      setActivityByConv((prev) =>
        (prev[activeConvId] ?? null) === act
          ? prev
          : { ...prev, [activeConvId]: act }
      );
    },
    [activeConvId]
  );

  const dispatchMessageToConv = useCallback(
    (
      convId: string,
      payload: {
        text: string;
        attachment?: MessageAttachment;
        isSilent?: boolean;
        replyTo?: ReplyReference;
      }
    ) => {
      const convSnapshot = conversations.find((c) => c.id === convId);
      const timestamp = Date.now();
      const msgId = `msg-${timestamp}-${Math.random().toString(36).slice(2, 6)}`;
      const expiresAt =
        convSnapshot?.autoDeleteSeconds && convSnapshot.autoDeleteSeconds > 0
          ? timestamp + convSnapshot.autoDeleteSeconds * 1000
          : undefined;

      const result = sendMessageToState(
        conversations,
        messagesByConv,
        convId,
        {
          senderId: currentUser.id,
          senderName:
            convSnapshot?.kind === 'channel'
              ? convSnapshot.participant.name
              : currentUser.name,
          text: payload.text,
          timestamp,
          replyTo: payload.replyTo,
          attachment: payload.attachment,
          isSilent: payload.isSilent,
          expiresAt,
          status: isOffline ? 'queued' : 'delivered',
        },
        msgId
      );

      setConversations(result.conversations);
      setMessagesByConv(result.messagesByConv);

      if (convSnapshot?.slowModeSeconds && convSnapshot.slowModeSeconds > 0) {
        setSlowModeCooldownUntil((prev) => ({
          ...prev,
          [convId]: timestamp + convSnapshot.slowModeSeconds! * 1000,
        }));
        setSlowModeTick(timestamp);
      }

      if (isOffline) {
        showToast('Offline · queued for auto-retry');
        return;
      }

      if (payload.isSilent) {
        showToast('Sent silently');
      }

      // Personal vault ("Saved Messages") and Broadcast Channels do not simulate auto-replies
      if (convId === 'conv-saved' || convSnapshot?.kind === 'channel') {
        return;
      }

      const replyPool = CONTEXTUAL_REPLIES[convId] ??
        (convSnapshot?.kind === 'group'
          ? [
              `${convSnapshot.members?.find((m) => m.profile.id !== currentUser.id)?.profile.name ?? 'Claire Vance'}: Reviewed in the group thread — looks crystalline.`,
              `${convSnapshot.members?.find((m) => m.profile.id !== currentUser.id)?.profile.name ?? 'Julian Mercer'}: Pinned the reference spec for the team.`,
            ]
          : [
              'Received cleanly — reviewing the details now.',
              'Noted. Let us follow up on this shortly.',
            ]);

      const currentIdx = replyCountRef.current[convId] ?? 0;
      replyCountRef.current[convId] = currentIdx + 1;
      const rawReplyText = replyPool[currentIdx % replyPool.length];

      let replySenderId = convSnapshot?.participant.id ?? 'u-reply';
      let replySenderName: string | undefined = undefined;
      let replyText = rawReplyText;

      if (convSnapshot?.kind === 'group') {
        const colonIdx = rawReplyText.indexOf(': ');
        if (colonIdx > 0 && colonIdx < 32) {
          const parsedName = rawReplyText.slice(0, colonIdx);
          replyText = rawReplyText.slice(colonIdx + 2);
          replySenderName = parsedName;
          const matchedMember = convSnapshot.members?.find(
            (m) => m.profile.name === parsedName
          );
          if (matchedMember) {
            replySenderId = matchedMember.profile.id;
          }
        } else {
          const fallbackMember = convSnapshot.members?.find(
            (m) => m.profile.id !== currentUser.id
          );
          replySenderId = fallbackMember?.profile.id ?? 'u-claire';
          replySenderName = fallbackMember?.profile.name ?? 'Claire Vance';
        }
      }

      window.setTimeout(() => {
        setActivityByConv((prev) => ({ ...prev, [convId]: 'typing' }));
      }, 550);

      window.setTimeout(() => {
        setActivityByConv((prev) => ({ ...prev, [convId]: null }));
        const replyTimestamp = Date.now();
        const replyId = `msg-${replyTimestamp}-r`;

        setMessagesByConv((prevMsgs) => {
          const currentList = prevMsgs[convId] ?? [];
          const markedReadList = currentList.map((m) =>
            m.senderId === currentUser.id ? { ...m, status: 'read' as const } : m
          );
          const replyMsg: Message = {
            id: replyId,
            conversationId: convId,
            senderId: replySenderId,
            senderName: replySenderName,
            text: replyText,
            timestamp: replyTimestamp,
            status: 'read',
            reactions: [],
            expiresAt:
              convSnapshot?.autoDeleteSeconds && convSnapshot.autoDeleteSeconds > 0
                ? replyTimestamp + convSnapshot.autoDeleteSeconds * 1000
                : undefined,
          };
          return {
            ...prevMsgs,
            [convId]: [...markedReadList, replyMsg],
          };
        });

        const previewLine =
          convSnapshot?.kind === 'group' && replySenderName
            ? `${replySenderName}: ${replyText}`
            : replyText;

        setConversations((prevConvs) =>
          prevConvs.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  lastMessagePreview: previewLine,
                  lastMessageTime: replyTimestamp,
                  lastMessageSenderId: replySenderId,
                }
              : c
          )
        );
      }, 1850);
    },
    [conversations, messagesByConv, currentUser.id, currentUser.name, isOffline, showToast]
  );

  const handleSendMessage = (payload: {
    text: string;
    attachment?: MessageAttachment;
    isSilent?: boolean;
  }) => {
    if (!activeConvId) return;
    dispatchMessageToConv(activeConvId, {
      ...payload,
      replyTo: replyTo ?? undefined,
    });
    setReplyTo(null);
  };

  const handleScheduleMessage = (payload: {
    text: string;
    attachment?: MessageAttachment;
    isSilent?: boolean;
    deliverAt: number;
  }) => {
    if (!activeConvId) return;
    const sched: ScheduledMessage = {
      id: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      conversationId: activeConvId,
      text: payload.text,
      attachment: payload.attachment,
      replyTo: replyTo ?? undefined,
      isSilent: payload.isSilent,
      deliverAt: payload.deliverAt,
    };
    setScheduledMessages((prev) => [...prev, sched]);
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConvId ? { ...c, draft: undefined } : c))
    );
    setReplyTo(null);
    showToast(`Scheduled · ${formatScheduledDateTime(payload.deliverAt)}`);
  };

  // Real auto-delete message expiration + scheduled message delivery loop
  const hasExpiringMessages = useMemo(
    () =>
      Object.values(messagesByConv).some((list) =>
        list.some((m) => m.expiresAt !== undefined)
      ),
    [messagesByConv]
  );

  useEffect(() => {
    if (!hasExpiringMessages && scheduledMessages.length === 0) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      if (hasExpiringMessages) {
        const pruned = pruneExpiredMessages(conversations, messagesByConv, now);
        if (pruned.changed) {
          setConversations(pruned.conversations);
          setMessagesByConv(pruned.messagesByConv);
        }
      }
      if (scheduledMessages.length > 0) {
        const due = scheduledMessages.filter((s) => s.deliverAt <= now);
        if (due.length > 0) {
          setScheduledMessages((prev) => prev.filter((s) => s.deliverAt > now));
          due.forEach((item) => {
            dispatchMessageToConv(item.conversationId, {
              text: item.text,
              attachment: item.attachment,
              isSilent: item.isSilent,
              replyTo: item.replyTo,
            });
          });
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    hasExpiringMessages,
    scheduledMessages,
    conversations,
    messagesByConv,
    dispatchMessageToConv,
  ]);

  // Upload Queue Progress Ring ticker + auto-completion
  const dispatchMessageRef = useRef(dispatchMessageToConv);
  dispatchMessageRef.current = dispatchMessageToConv;

  useEffect(() => {
    if (uploadQueue.length === 0) return;
    const id = window.setInterval(() => {
      setUploadQueue((prev) => {
        const completed: UploadQueueItem[] = [];
        const remaining: UploadQueueItem[] = [];
        for (const item of prev) {
          if (item.isPaused) {
            remaining.push(item);
            continue;
          }
          const nextProg = Math.min(100, item.progress + 18);
          if (nextProg >= 100) {
            completed.push({ ...item, progress: 100 });
          } else {
            remaining.push({ ...item, progress: nextProg });
          }
        }
        if (completed.length > 0) {
          window.setTimeout(() => {
            completed.forEach((done) => {
              dispatchMessageRef.current(done.conversationId, {
                text: '',
                attachment: done.attachment,
              });
              setActivityByConv((act) => ({
                ...act,
                [done.conversationId]: null,
              }));
            });
          }, 0);
        }
        return remaining;
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [uploadQueue.length]);

  // Global Audio Playback Ticker (syncs Voice Waveform & Audio Mini Player)
  useEffect(() => {
    if (!audioPlayback || !audioPlayback.isPlaying) return;
    const id = window.setInterval(() => {
      setAudioPlayback((prev) => {
        if (!prev || !prev.isPlaying) return prev;
        const nextSec = prev.progressSeconds + 0.25 * prev.speed;
        if (nextSec >= prev.durationSeconds) {
          glassAudio.stop();
          const msgList = messagesByConv[prev.conversationId] ?? [];
          const targetMsg = msgList.find((m) => m.id === prev.messageId);
          if (targetMsg?.attachment?.isViewOnce) {
            window.setTimeout(() => {
              setMessagesByConv((mState) =>
                markViewOnceConsumedInState(
                  mState,
                  prev.conversationId,
                  prev.messageId
                )
              );
              showToast('View-Once voice note cleared');
            }, 0);
          }
          return { ...prev, isPlaying: false, progressSeconds: 0 };
        }
        return { ...prev, progressSeconds: nextSec };
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [audioPlayback?.isPlaying, audioPlayback?.messageId, messagesByConv, showToast]);

  // Slow Mode 1s live countdown ticker
  const activeCooldownEnd = activeConvId
    ? slowModeCooldownUntil[activeConvId] ?? 0
    : 0;
  const slowModeRemainingSeconds =
    activeCooldownEnd > slowModeTick
      ? Math.ceil((activeCooldownEnd - slowModeTick) / 1000)
      : 0;

  useEffect(() => {
    if (slowModeRemainingSeconds <= 0) return;
    const id = window.setInterval(() => {
      setSlowModeTick(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [slowModeRemainingSeconds]);

  const handleSaveEdit = (messageId: string, newText: string) => {
    if (!activeConvId) return;
    const res = editMessageInState(
      conversations,
      messagesByConv,
      activeConvId,
      messageId,
      newText
    );
    setConversations(res.conversations);
    setMessagesByConv(res.messagesByConv);
    setEditingMessage(null);
    showToast('Message edited');
  };

  const handleToggleReaction = (messageId: string, symbol: string) => {
    if (!activeConvId) return;
    setMessagesByConv((prev) =>
      toggleReactionOnMessage(prev, activeConvId, messageId, symbol, currentUser.id)
    );
  };

  const handleTogglePinMessage = (messageId: string) => {
    if (!activeConvId) return;
    const targetMsg = activeMessages.find((m) => m.id === messageId);
    setMessagesByConv((prev) =>
      togglePinMessageInState(prev, activeConvId, messageId)
    );
    if (
      activeConversation?.kind === 'group' ||
      activeConversation?.kind === 'channel'
    ) {
      setConversations((prev) =>
        appendAdminLog(
          prev,
          activeConvId,
          currentUser.name,
          targetMsg?.isPinned ? 'Unpinned a message' : 'Pinned a message'
        )
      );
    }
  };

  const handleVotePoll = (messageId: string, optionId: string) => {
    if (!activeConvId) return;
    setMessagesByConv((prev) =>
      voteOnPollMessage(prev, activeConvId, messageId, optionId, currentUser.id)
    );
  };

  const handleSaveToVault = (msg: Message) => {
    const senderLabel =
      msg.senderId === currentUser.id
        ? currentUser.name
        : msg.senderName ?? activeConversation?.participant.name ?? 'Studio Contact';
    const res = forwardMessagesToConversation(
      conversations,
      messagesByConv,
      'conv-saved',
      [msg],
      currentUser.id,
      Date.now(),
      () => senderLabel
    );
    setConversations(res.conversations);
    setMessagesByConv(res.messagesByConv);
    showToast('Saved to Saved Messages');
  };

  const handleCycleAutoDelete = () => {
    if (!activeConvId) return;
    const steps = [0, 10, 60, 3600];
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== activeConvId) return c;
        const curIdx = steps.indexOf(c.autoDeleteSeconds ?? 0);
        const nextVal = steps[(curIdx + 1) % steps.length];
        showToast(
          nextVal === 0
            ? 'Auto-delete timer disabled'
            : `Auto-delete timer set to ${nextVal < 60 ? `${nextVal}s` : nextVal < 3600 ? `${nextVal / 60}m` : '1h'}`
        );
        return { ...c, autoDeleteSeconds: nextVal };
      })
    );
  };

  const handleEndCall = (callEvent: CallEventInfo) => {
    if (!activeCall) return;
    const { convId } = activeCall;
    const timestamp = Date.now();
    const callMsgId = `call-${timestamp}-${Math.random().toString(36).slice(2, 5)}`;

    const res = addCallEventMessage(
      conversations,
      messagesByConv,
      convId,
      callEvent,
      currentUser.id,
      timestamp,
      callMsgId
    );
    setConversations(res.conversations);
    setMessagesByConv(res.messagesByConv);
    setActiveCall(null);
  };

  const handleConfirmDelete = (scope: 'me' | 'everyone') => {
    if (!deleteDialog) return;
    const { mode, convId, messageIds } = deleteDialog;

    if (mode === 'delete-messages' && messageIds && messageIds.length > 0) {
      const prevMessages = messagesByConv[convId] ?? [];
      const prevConv = conversations.find((c) => c.id === convId);

      const res = deleteMessagesBatch(
        conversations,
        messagesByConv,
        convId,
        messageIds
      );
      setConversations(res.conversations);
      setMessagesByConv(res.messagesByConv);
      setIsSelectionMode(false);
      setSelectedMsgIds([]);

      if (prevConv) {
        if (undoTimerRef.current !== null) {
          window.clearTimeout(undoTimerRef.current);
        }
        setUndoDelete({
          convId,
          prevMessages,
          prevConv,
          label:
            scope === 'everyone'
              ? 'Deleted for both sides'
              : 'Deleted from your view',
        });
        undoTimerRef.current = window.setTimeout(() => {
          setUndoDelete(null);
        }, 3000);
      } else {
        showToast(
          scope === 'everyone'
            ? 'Deleted for both sides'
            : 'Deleted from your view'
        );
      }
    } else if (mode === 'clear-chat') {
      setMessagesByConv((prev) => ({ ...prev, [convId]: [] }));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, lastMessagePreview: 'History cleared', unreadCount: 0 }
            : c
        )
      );
      setIsInspectorOpen(false);
      showToast(
        scope === 'everyone'
          ? 'Chat cleared for both sides'
          : 'Chat cleared for you'
      );
    } else if (mode === 'delete-chat') {
      const remaining = conversations.filter((c) => c.id !== convId);
      setConversations(remaining);
      setMessagesByConv((prev) => {
        const next = { ...prev };
        delete next[convId];
        return next;
      });
      if (activeConvId === convId) {
        setActiveConvId(remaining[0]?.id ?? null);
        setMobileThreadOpen(false);
      }
      setIsInspectorOpen(false);
      showToast(
        scope === 'everyone'
          ? 'Conversation deleted for both sides'
          : 'Conversation removed'
      );
    }
    setDeleteDialog(null);
  };

  const handleUndoDelete = () => {
    if (!undoDelete) return;
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    const { convId, prevMessages, prevConv } = undoDelete;
    setMessagesByConv((prev) => ({ ...prev, [convId]: prevMessages }));
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? prevConv : c))
    );
    setUndoDelete(null);
    showToast('Restored deleted messages');
  };

  const handleForwardToTarget = (
    targetConvId: string,
    options?: { hideAuthor?: boolean; hideCaption?: boolean }
  ) => {
    if (!forwardMessagesList || forwardMessagesList.length === 0) return;
    const targetConv = conversations.find((c) => c.id === targetConvId);
    const res = forwardMessagesToConversation(
      conversations,
      messagesByConv,
      targetConvId,
      forwardMessagesList,
      currentUser.id,
      Date.now(),
      (msg) =>
        msg.senderId === currentUser.id
          ? currentUser.name
          : msg.senderName ?? activeConversation?.participant.name ?? 'Studio Contact',
      options
    );
    setConversations(res.conversations);
    setMessagesByConv(res.messagesByConv);
    setForwardMessagesList(null);
    setIsSelectionMode(false);
    setSelectedMsgIds([]);
    handleSelectConversation(targetConvId);
    showToast(
      options?.hideAuthor
        ? `Forwarded anonymously to ${targetConv?.participant.name ?? 'chat'}`
        : `Forwarded to ${targetConv?.participant.name ?? 'chat'}`
    );
  };

  const handleStartConversationWithContact = (profile: UserProfile) => {
    const existing = conversations.find(
      (c) => (c.kind ?? 'direct') === 'direct' && c.participant.id === profile.id
    );
    if (existing) {
      handleSelectConversation(existing.id);
      setIsNewMessageOpen(false);
      return;
    }

    const newConvId = `conv-${profile.id}`;
    const now = Date.now();
    const newConv: Conversation = {
      id: newConvId,
      kind: 'direct',
      participant: profile,
      unreadCount: 0,
      isPinned: false,
      isMuted: false,
      lastMessagePreview: 'New studio conversation',
      lastMessageTime: now,
      lastMessageSenderId: currentUser.id,
    };

    setConversations((prev) => [newConv, ...prev]);
    setMessagesByConv((prev) => ({ ...prev, [newConvId]: [] }));
    setActiveConvId(newConvId);
    setMobileThreadOpen(true);
    setIsNewMessageOpen(false);
  };

  const handleCreateEntity = (params: {
    kind: Extract<ConversationKind, 'group' | 'channel'>;
    name: string;
    bio: string;
    handleSlug: string;
    isPublic: boolean;
    selectedMembers: UserProfile[];
  }) => {
    const timestamp = Date.now();
    const id = `conv-${params.kind}-${timestamp.toString(36)}`;
    const { conversation, initialMessages } = createGroupOrChannelConversation({
      id,
      kind: params.kind,
      name: params.name,
      bio: params.bio,
      handleSlug: params.handleSlug,
      isPublic: params.isPublic,
      owner: currentUser,
      selectedMembers: params.selectedMembers,
      timestamp,
    });

    setConversations((prev) => [conversation, ...prev]);
    setMessagesByConv((prev) => ({ ...prev, [id]: initialMessages }));
    setActiveConvId(id);
    setMobileThreadOpen(true);
    setCreateEntityKind(null);
    setIsInChatSearchOpen(false);
    setInChatSearchQuery('');
    showToast(
      params.kind === 'channel'
        ? `Channel “${conversation.participant.name}” created`
        : `Group “${conversation.participant.name}” created`
    );
  };

  const handleUpdateMemberRole = (userId: string, role: MemberRole) => {
    if (!activeConvId) return;
    setConversations((prev) =>
      appendAdminLog(
        updateGroupMemberRole(prev, activeConvId, userId, role),
        activeConvId,
        currentUser.name,
        role === 'admin' ? 'Promoted member to Admin' : 'Changed role to Member'
      )
    );
    showToast(role === 'admin' ? 'Promoted to Administrator' : 'Changed to Member');
  };

  const handleUpdateMemberPermissions = (
    userId: string,
    perms: Partial<AdminPermissions>
  ) => {
    if (!activeConvId) return;
    setConversations((prev) =>
      updateGroupMemberPermissions(prev, activeConvId, userId, perms)
    );
  };

  const handleAddMember = (profile: UserProfile) => {
    if (!activeConvId) return;
    setConversations((prev) =>
      appendAdminLog(
        addMemberToConversation(prev, activeConvId, profile),
        activeConvId,
        currentUser.name,
        `Added ${profile.name} to conversation`
      )
    );
    showToast(`Added ${profile.name}`);
  };

  const handleRemoveMember = (userId: string) => {
    if (!activeConvId) return;
    setConversations((prev) =>
      appendAdminLog(
        removeMemberFromConversation(prev, activeConvId, userId),
        activeConvId,
        currentUser.name,
        'Removed a member'
      )
    );
    showToast('Member removed');
  };

  const handleUpdateEntityInfo = (patch: {
    name?: string;
    bio?: string;
    slowModeSeconds?: number;
  }) => {
    if (!activeConvId) return;
    setConversations((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== activeConvId) return c;
        return {
          ...c,
          slowModeSeconds:
            patch.slowModeSeconds !== undefined
              ? patch.slowModeSeconds
              : c.slowModeSeconds,
          participant: {
            ...c.participant,
            name: patch.name !== undefined ? patch.name : c.participant.name,
            bio: patch.bio !== undefined ? patch.bio : c.participant.bio,
          },
        };
      });
      return appendAdminLog(
        updated,
        activeConvId,
        currentUser.name,
        patch.slowModeSeconds !== undefined
          ? `Set slow mode to ${patch.slowModeSeconds}s`
          : 'Updated group profile info'
      );
    });
    showToast('Space settings updated');
  };

  const handleApproveJoinRequest = (requestId: string) => {
    if (!activeConvId) return;
    setConversations((prev) =>
      approveJoinRequestInState(prev, activeConvId, requestId, currentUser.name)
    );
    showToast('Join request approved');
  };

  const handleDeclineJoinRequest = (requestId: string) => {
    if (!activeConvId) return;
    setConversations((prev) =>
      declineJoinRequestInState(prev, activeConvId, requestId, currentUser.name)
    );
    showToast('Join request declined');
  };

  const handleSimulateJoinRequest = () => {
    if (!activeConvId || !activeConversation) return;
    const existingIds = new Set([
      ...(activeConversation.members ?? []).map((m) => m.profile.id),
      ...(activeConversation.joinRequests ?? []).map((r) => r.profile.id),
    ]);
    const candidate =
      DIRECTORY_CONTACTS.find((c) => !existingIds.has(c.id)) ??
      DIRECTORY_CONTACTS[0];
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConvId
          ? {
              ...c,
              joinRequests: [
                ...(c.joinRequests ?? []),
                {
                  id: `jr-${Date.now()}`,
                  profile: candidate,
                  message: 'Requesting studio access via invite link',
                  requestedAt: Date.now(),
                },
              ],
            }
          : c
      )
    );
    showToast(`New join request from ${candidate.name}`);
  };

  // Multi-file upload queue & drag-and-drop helpers
  const handleEnqueueFiles = useCallback(
    (files: File[]) => {
      if (!activeConvId || files.length === 0) return;
      const newItems: UploadQueueItem[] = files.map((file, idx) => {
        const objectUrl = URL.createObjectURL(file);
        const ext = file.name.includes('.')
          ? file.name.split('.').pop()?.toUpperCase() ?? 'FILE'
          : 'FILE';
        const sizeLabel =
          file.size >= 1024 * 1024
            ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.max(1, Math.round(file.size / 1024))} KB`;
        const isImg = file.type.startsWith('image/');
        const isAud = file.type.startsWith('audio/');
        const attachment: MessageAttachment = isImg
          ? {
              id: `att-img-${Date.now()}-${idx}`,
              type: 'image',
              title: file.name,
              subtitle: `Uploaded · ${sizeLabel}`,
              url: objectUrl,
            }
          : isAud
            ? {
                id: `att-aud-${Date.now()}-${idx}`,
                type: 'audio',
                title: file.name.replace(/\.[^.]+$/, ''),
                artist: currentUser.name,
                isMusicTrack: true,
                durationSeconds: 145,
                url: objectUrl,
                waveform: [0.3, 0.7, 0.85, 0.5, 0.8, 0.6, 0.9, 0.55, 0.75, 0.45, 0.65, 0.82],
              }
            : {
                id: `att-doc-${Date.now()}-${idx}`,
                type: 'file',
                title: file.name,
                fileExtension: ext,
                fileSizeLabel: sizeLabel,
                subtitle: `${ext} · ${sizeLabel}`,
                url: objectUrl,
              };
        return {
          id: `up-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          conversationId: activeConvId,
          fileName: file.name,
          fileSizeLabel: sizeLabel,
          progress: 12,
          isPaused: false,
          attachment,
        };
      });
      setUploadQueue((prev) => [...prev, ...newItems]);
      setActivityByConv((prev) => ({ ...prev, [activeConvId]: 'uploading' }));
      showToast(
        files.length > 1
          ? `Uploading ${files.length} files...`
          : `Uploading ${files[0].name}...`
      );
    },
    [activeConvId, currentUser.name, showToast]
  );

  // Audio Mini Player & Waveform Scrubbing Controls
  const playableAudioMessages = useMemo(() => {
    if (!audioPlayback) return [];
    const list = messagesByConv[audioPlayback.conversationId] ?? [];
    return list.filter((m) => m.attachment?.type === 'audio' && !m.attachment.viewOnceConsumed);
  }, [audioPlayback, messagesByConv]);

  const handlePlayAudio = useCallback(
    (msg: Message, startSeconds?: number) => {
      if (!msg.attachment || msg.attachment.type !== 'audio') return;
      if (msg.attachment.viewOnceConsumed) return;

      if (audioPlayback && audioPlayback.messageId === msg.id && startSeconds === undefined) {
        const nextPlaying = !audioPlayback.isPlaying;
        if (nextPlaying) {
          glassAudio.startPlayback(
            msg.attachment.url,
            audioPlayback.speed,
            Boolean(msg.attachment.isMusicTrack)
          );
        } else {
          glassAudio.stop();
        }
        setAudioPlayback((prev) => (prev ? { ...prev, isPlaying: nextPlaying } : null));
        return;
      }

      const speed = audioPlayback?.speed ?? 1;
      const isMusic = Boolean(msg.attachment.isMusicTrack);
      glassAudio.startPlayback(msg.attachment.url, speed, isMusic);
      if (startSeconds !== undefined) {
        glassAudio.seekTo(startSeconds);
      }

      setAudioPlayback({
        messageId: msg.id,
        conversationId: msg.conversationId,
        title: msg.attachment.title ?? 'Voice Note',
        subtitle:
          msg.attachment.artist ??
          msg.senderName ??
          (msg.senderId === currentUser.id ? currentUser.name : 'Studio Voice'),
        isMusicTrack: isMusic,
        isPlaying: true,
        progressSeconds: startSeconds ?? 0,
        durationSeconds: msg.attachment.durationSeconds ?? 18,
        speed,
      });
    },
    [audioPlayback, currentUser.id, currentUser.name]
  );

  const handleSeekAudio = useCallback(
    (messageId: string, seconds: number) => {
      glassAudio.seekTo(seconds);
      if (audioPlayback && audioPlayback.messageId === messageId) {
        setAudioPlayback((prev) =>
          prev ? { ...prev, progressSeconds: seconds } : null
        );
        return;
      }
      const targetMsg = activeMessages.find((m) => m.id === messageId);
      if (targetMsg) {
        handlePlayAudio(targetMsg, seconds);
      }
    },
    [audioPlayback, activeMessages, handlePlayAudio]
  );

  const handleCycleAudioSpeed = useCallback(() => {
    setAudioPlayback((prev) => {
      if (!prev) return null;
      const nextSpeed: 1 | 1.5 | 2 =
        prev.speed === 1 ? 1.5 : prev.speed === 1.5 ? 2 : 1;
      glassAudio.setSpeed(nextSpeed);
      return { ...prev, speed: nextSpeed };
    });
  }, []);

  const handleStepAudioTrack = (delta: -1 | 1) => {
    if (!audioPlayback || playableAudioMessages.length < 2) return;
    const idx = playableAudioMessages.findIndex(
      (m) => m.id === audioPlayback.messageId
    );
    const nextIdx =
      (idx + delta + playableAudioMessages.length) % playableAudioMessages.length;
    handlePlayAudio(playableAudioMessages[nextIdx], 0);
  };

  const handleSwipeReply = useCallback(
    (msg: Message, quotedText?: string) => {
      const senderName =
        msg.senderId === currentUser.id
          ? currentUser.name
          : msg.senderName ?? activeConversation?.participant.name ?? 'Studio Contact';
      setEditingMessage(null);
      setReplyTo({
        messageId: msg.id,
        senderName,
        previewText: msg.text || msg.attachment?.title || 'Attachment',
        quotedText,
      });
    },
    [currentUser.id, currentUser.name, activeConversation]
  );

  const handleResetDemo = () => {
    glassAudio.stop();
    setAudioPlayback(null);
    window.localStorage.removeItem(STORAGE_KEY);
    setCurrentUser(CURRENT_USER);
    setConversations(INITIAL_CONVERSATIONS);
    setMessagesByConv(INITIAL_MESSAGES);
    setActiveConvId(INITIAL_CONVERSATIONS[0].id);
    setSessionUnreadCount(INITIAL_CONVERSATIONS[0].unreadCount ?? 0);
    setBackdropBlur(45);
    setScheduledMessages([]);
    setScheduledCalls([]);
    setUploadQueue([]);
    setReplyTo(null);
    setEditingMessage(null);
    setFilterTab('all');
    setIsInChatSearchOpen(false);
    setInChatSearchQuery('');
    setIsSelectionMode(false);
    setSelectedMsgIds([]);
    showToast('Default conversations restored');
  };

  const allKnownContacts = useMemo(() => {
    const directProfiles = conversations
      .filter((c) => (c.kind ?? 'direct') === 'direct' && c.id !== 'conv-saved')
      .map((c) => c.participant);
    const merged = [...directProfiles];
    for (const d of DIRECTORY_CONTACTS) {
      if (!merged.some((p) => p.id === d.id)) {
        merged.push(d);
      }
    }
    return merged;
  }, [conversations]);

  const deleteDialogTargetName = useMemo(() => {
    if (!deleteDialog) return '';
    return (
      conversations.find((c) => c.id === deleteDialog.convId)?.participant.name ??
      'contact'
    );
  }, [deleteDialog, conversations]);

  const activeContextMessage = useMemo(
    () =>
      openContextMenuMsgId
        ? activeMessages.find((m) => m.id === openContextMenuMsgId) ?? null
        : null,
    [activeMessages, openContextMenuMsgId]
  );

  const bgBlurPx =
    backdropBlur <= 0
      ? 0
      : Number((Math.pow(backdropBlur / 100, 1.3) * 13).toFixed(1));

  const headerOffsetClass =
    (pinnedMessages.length > 0 && isInChatSearchOpen) || audioPlayback
      ? 'pt-44 sm:pt-48 md:pt-52'
      : pinnedMessages.length > 0 || isInChatSearchOpen || (scheduledCalls.some((s) => s.conversationId === activeConvId))
        ? 'pt-34 sm:pt-36 md:pt-40'
        : 'pt-22 sm:pt-24 md:pt-28';

  const contextSafeTopClass =
    pinnedMessages.length > 0 && isInChatSearchOpen
      ? 'top-40 sm:top-44 md:top-48'
      : pinnedMessages.length > 0 || isInChatSearchOpen
        ? 'top-32 sm:top-36 md:top-38'
        : 'top-20 sm:top-24 md:top-26';

  const channelCommentsMsg = useMemo(
    () =>
      channelCommentsMsgId
        ? activeMessages.find((m) => m.id === channelCommentsMsgId) ?? null
        : null,
    [channelCommentsMsgId, activeMessages]
  );

  const channelStatsMsg = useMemo(
    () =>
      channelStatsMsgId
        ? activeMessages.find((m) => m.id === channelStatsMsgId) ?? null
        : null,
    [channelStatsMsgId, activeMessages]
  );

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden bg-transparent text-zinc-900 dark:text-zinc-100">
      {/* Nature Environment Layer — Dedicated Daylight & Midnight Alpine Landscapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#cfe0ef] dark:bg-[#04070d]"
      >
        <img
          src={themeMode === 'dark' ? DARK_NATURE_BACKDROP : LIGHT_NATURE_BACKDROP}
          alt=""
          loading="eager"
          decoding="sync"
          style={{
            filter: bgBlurPx > 0 ? `blur(${bgBlurPx}px)` : undefined,
            transform: bgBlurPx > 0 ? 'scale(1.04)' : undefined,
          }}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-100 contrast-[1.05] brightness-[1.02] transition-[filter,transform] duration-200"
        />
        {themeMode === 'dark' ? (
          <>
            <div className="lg-caustic-orb-a absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-white/[0.04] blur-[95px]" />
            <div className="lg-caustic-orb-b absolute -bottom-24 right-10 h-[380px] w-[380px] rounded-full bg-slate-200/[0.03] blur-[100px]" />
          </>
        ) : (
          <>
            <div className="lg-caustic-orb-a absolute -left-20 -top-20 h-[400px] w-[400px] rounded-full bg-white/14 blur-[90px]" />
            <div className="lg-caustic-orb-b absolute -bottom-20 right-10 h-[380px] w-[380px] rounded-full bg-sky-200/12 blur-[95px]" />
          </>
        )}
      </div>

      {/* Ephemeral Liquid Glass Toast + 3s Interactive Undo Delete Toast */}
      <AnimatePresence>
        {(undoDelete || toastMessage) && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.95 }}
            className="lg-popover pointer-events-auto fixed left-1/2 top-5 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-full px-4 py-2 text-xs font-medium text-zinc-900 dark:text-white"
          >
            <span>{undoDelete ? undoDelete.label : toastMessage}</span>
            {undoDelete && (
              <button
                type="button"
                onClick={handleUndoDelete}
                className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-semibold text-white transition-transform active:scale-95 dark:bg-white dark:text-black"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Undo</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Responsive Liquid Glass Shell — Visible Nature Framing on Both Desktop & Phones */}
      <div
        className={`relative z-10 flex h-full w-full gap-0 p-1.5 sm:p-2.5 md:gap-3 md:p-3 lg:gap-4 lg:p-4 transition-all duration-150 ${
          isGlobalSearchOpen
            ? 'pointer-events-none invisible scale-[0.985] opacity-0'
            : 'visible scale-100 opacity-100'
        }`}
      >
        {/* Left Conversation Sidebar */}
        <div
          className={`${
            mobileThreadOpen ? 'hidden md:flex' : 'flex'
          } h-full w-full shrink-0 md:w-[310px] lg:w-[356px] xl:w-[376px]`}
        >
          <Sidebar
            currentUser={currentUser}
            conversations={visibleConversations}
            activeConvId={activeConvId}
            filterTab={filterTab}
            activityByConv={activityByConv}
            densityMode={densityMode}
            unreadTotal={unreadTotal}
            archivedCount={archivedCount}
            onFilterChange={setFilterTab}
            onSelectConversation={handleSelectConversation}
            onTogglePin={(id) =>
              setConversations((prev) => togglePinConversation(prev, id))
            }
            onToggleMute={(id) =>
              setConversations((prev) => toggleMuteConversation(prev, id))
            }
            onToggleUnread={(id) =>
              setConversations((prev) => toggleUnreadConversation(prev, id))
            }
            onToggleArchive={(id) =>
              setConversations((prev) => toggleArchiveConversation(prev, id))
            }
            onClearChat={(id) => setDeleteDialog({ mode: 'clear-chat', convId: id })}
            onBulkMarkRead={(ids) => {
              setConversations((prev) => markConversationsReadBatch(prev, ids));
              showToast(`Marked ${ids.length} chats read`);
            }}
            onBulkArchive={(ids) => {
              setConversations((prev) => archiveConversationsBatch(prev, ids));
              showToast(`Archived ${ids.length} chats`);
            }}
            onBulkMute={(ids) => {
              setConversations((prev) => muteConversationsBatch(prev, ids, true));
              showToast(`Muted ${ids.length} chats`);
            }}
            onOpenNewPrivateChat={() => setIsNewMessageOpen(true)}
            onOpenCreateEntity={(kind) => setCreateEntityKind(kind)}
            onOpenSearchWindow={() => setIsGlobalSearchOpen(true)}
            onOpenEnvironmentSettings={() => setIsSettingsOpen(true)}
            themeMode={themeMode}
            onToggleTheme={() =>
              setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'))
            }
          />
        </div>

        {/* Center Conversation Room (Supports Multi-File Drag-and-Drop) */}
        <main
          aria-label="Active conversation"
          onDragEnter={(e) => {
            if (e.dataTransfer?.types?.includes('Files')) {
              e.preventDefault();
              setIsDragOver(true);
            }
          }}
          onDragOver={(e) => {
            if (e.dataTransfer?.types?.includes('Files')) {
              e.preventDefault();
              setIsDragOver(true);
            }
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDragOver(false);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            if (!activeConvId) return;
            const dropped = e.dataTransfer?.files
              ? Array.from(e.dataTransfer.files)
              : [];
            if (dropped.length === 0) return;
            if (dropped.length === 1 && dropped[0].type.startsWith('image/')) {
              const url = URL.createObjectURL(dropped[0]);
              setPhotoEditorDraft({ url, name: dropped[0].name });
              return;
            }
            handleEnqueueFiles(dropped);
          }}
          className={`${
            mobileThreadOpen ? 'flex' : 'hidden md:flex'
          } lg-surface-shell relative h-full min-w-0 flex-1 flex-col overflow-hidden rounded-[24px] md:rounded-[28px]`}
        >
          {isDragOver && (
            <div className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 bg-white/55 backdrop-blur-xl dark:bg-black/65">
              <div className="lg-crystal-control flex h-14 w-14 items-center justify-center rounded-3xl text-zinc-900 dark:text-white">
                <UploadCloud className="h-6 w-6" />
              </div>
              <p className="font-display text-sm font-semibold text-zinc-900 dark:text-white">
                Drop files to upload to chat
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300">
                Single images open Studio Editor · Multiple files queue with progress rings
              </p>
            </div>
          )}

          {activeConversation ? (
            <>
              <ConversationHeader
                conversation={activeConversation}
                activityStatus={activityByConv[activeConversation.id] ?? null}
                pinnedMessages={pinnedMessages}
                scheduledCalls={scheduledCalls.filter(
                  (sc) => sc.conversationId === activeConversation.id
                )}
                miniPlayerSlot={
                  audioPlayback ? (
                    <AudioMiniPlayer
                      playback={audioPlayback}
                      hasMultipleTracks={playableAudioMessages.length > 1}
                      onTogglePlay={() => {
                        const convMsgs = messagesByConv[audioPlayback.conversationId] ?? [];
                        const target = convMsgs.find((m) => m.id === audioPlayback.messageId);
                        if (target) handlePlayAudio(target);
                      }}
                      onSeek={(sec) => handleSeekAudio(audioPlayback.messageId, sec)}
                      onCycleSpeed={handleCycleAudioSpeed}
                      onStepTrack={handleStepAudioTrack}
                      onJumpToMessage={() =>
                        handleJumpToMessage(
                          audioPlayback.conversationId,
                          audioPlayback.messageId
                        )
                      }
                      onClose={() => {
                        glassAudio.stop();
                        setAudioPlayback(null);
                      }}
                    />
                  ) : null
                }
                isInChatSearchOpen={isInChatSearchOpen}
                inChatSearchQuery={inChatSearchQuery}
                inChatMatches={inChatMatches}
                activeMatchIndex={clampedInChatMatchIdx}
                onBack={() => setMobileThreadOpen(false)}
                onToggleInspector={() => setIsInspectorOpen((o) => !o)}
                onToggleInChatSearch={() => {
                  setIsInChatSearchOpen((open) => {
                    if (open) {
                      setInChatSearchQuery('');
                      setInChatMatchIdx(0);
                    }
                    return !open;
                  });
                }}
                onInChatSearchChange={(q) => {
                  setInChatSearchQuery(q);
                  setInChatMatchIdx(0);
                }}
                onStepInChatMatch={handleStepInChatMatch}
                onStartCall={(mode) =>
                  setActiveCall({
                    convId: activeConversation.id,
                    participant: activeConversation.participant,
                    mode,
                    direction: 'outgoing',
                  })
                }
                onSimulateIncomingCall={(mode) =>
                  setActiveCall({
                    convId: activeConversation.id,
                    participant: activeConversation.participant,
                    mode,
                    direction: 'incoming',
                  })
                }
                onOpenScheduleCall={() => setIsScheduleCallOpen(true)}
                onToggleCallReminder={(callId) => {
                  setScheduledCalls((prev) =>
                    prev.map((sc) =>
                      sc.id === callId
                        ? { ...sc, reminderSet: !sc.reminderSet }
                        : sc
                    )
                  );
                  showToast('Call reminder updated');
                }}
                onCycleAutoDelete={handleCycleAutoDelete}
                onTogglePinChat={() =>
                  setConversations((prev) =>
                    togglePinConversation(prev, activeConversation.id)
                  )
                }
                onToggleMuteChat={() =>
                  setConversations((prev) =>
                    toggleMuteConversation(prev, activeConversation.id)
                  )
                }
                onToggleArchiveChat={() => {
                  setConversations((prev) =>
                    toggleArchiveConversation(prev, activeConversation.id)
                  );
                  showToast(
                    activeConversation.isArchived
                      ? 'Moved back to chats'
                      : 'Chat archived'
                  );
                }}
                onEnterSelectionMode={() => {
                  setIsSelectionMode(true);
                  setSelectedMsgIds([]);
                }}
                onClearChat={() =>
                  setDeleteDialog({
                    mode: 'clear-chat',
                    convId: activeConversation.id,
                  })
                }
                onDeleteChat={() =>
                  setDeleteDialog({
                    mode: 'delete-chat',
                    convId: activeConversation.id,
                  })
                }
                onJumpToMessage={(msgId) =>
                  handleJumpToMessage(activeConversation.id, msgId)
                }
                onUnpinMessage={handleTogglePinMessage}
                onOpenPinnedModal={() => setIsPinnedModalOpen(true)}
              />

              {/* Subtle Edge Scrims under Floating Header & Composer */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b from-white/18 to-transparent dark:from-black/28 dark:to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-white/22 to-transparent dark:from-black/32 dark:to-transparent"
              />

              {/* Floating Date Header on Scroll */}
              <AnimatePresence>
                {isScrolledUp && visibleDateLabel && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className={`pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 ${
                      pinnedMessages.length > 0 ? 'top-32 sm:top-36' : 'top-18 sm:top-20'
                    }`}
                  >
                    <span className="lg-popover rounded-full px-3.5 py-1 text-[11px] font-semibold text-zinc-800 dark:text-zinc-100">
                      {visibleDateLabel}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Scrollable Message Viewport */}
              <div
                ref={scrollContainerRef}
                onWheel={() => {
                  pinToBottomUntilRef.current = 0;
                }}
                onTouchMove={() => {
                  pinToBottomUntilRef.current = 0;
                }}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                  setIsScrolledUp(distFromBottom > 160);
                  const seps = el.querySelectorAll<HTMLElement>('[data-date-label]');
                  const topLine = el.getBoundingClientRect().top + 88;
                  let currentDate: string | null = null;
                  seps.forEach((sep) => {
                    if (sep.getBoundingClientRect().top <= topLine) {
                      currentDate = sep.getAttribute('data-date-label');
                    }
                  });
                  setVisibleDateLabel(currentDate);
                }}
                className={`lg-scroll flex-1 overflow-y-auto px-3 pb-28 sm:px-4 sm:pb-32 md:px-7 md:pb-36 ${headerOffsetClass}`}
              >
                {renderedMessageItems.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className="lg-crystal-control mb-3 flex h-14 w-14 items-center justify-center rounded-3xl text-zinc-600 dark:text-zinc-300">
                      <MessageSquare className="h-6 w-6 stroke-[1.5]" />
                    </div>
                    <p className="font-display text-base font-medium text-zinc-900 dark:text-white">
                      {activeConversation.participant.name}
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-zinc-500 dark:text-zinc-400">
                      Begin a private monochrome thread. Swipe left, double-tap, or hold any message for rich actions.
                    </p>
                  </div>
                ) : (
                  <motion.div
                    ref={threadContentRef}
                    key={activeConversation.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="mx-auto flex max-w-4xl flex-col"
                  >
                    {renderedMessageItems.map((item) => {
                      if (item.kind === 'date-separator') {
                        return (
                          <div
                            key={item.id}
                            data-date-label={item.label}
                            className="my-4 flex justify-center"
                          >
                            <span className="lg-crystal-control rounded-full px-3.5 py-1 text-[11px] font-medium tracking-[0.01em] text-zinc-700 dark:text-zinc-300">
                              {item.label}
                            </span>
                          </div>
                        );
                      }

                      if (item.kind === 'unread-separator') {
                        return (
                          <div
                            key={item.id}
                            className="my-4 flex items-center gap-3"
                          >
                            <span className="h-px flex-1 bg-zinc-900/20 dark:bg-white/25" />
                            <span className="lg-crystal-control rounded-full px-3 py-1 text-[11px] font-semibold text-zinc-900 dark:text-white">
                              {item.count} Unread {item.count === 1 ? 'message' : 'messages'}
                            </span>
                            <span className="h-px flex-1 bg-zinc-900/20 dark:bg-white/25" />
                          </div>
                        );
                      }

                      if (item.kind === 'call-event') {
                        return (
                          <CallEventPill key={item.id} message={item.message} />
                        );
                      }

                      const isOwn = item.message.senderId === currentUser.id;
                      const isMatchHighlighted =
                        highlightedMsgId === item.message.id ||
                        (isInChatSearchOpen &&
                          activeInChatMatchId === item.message.id);

                      return (
                        <MessageBubble
                          key={item.id}
                          message={item.message}
                          isOwn={isOwn}
                          isFirstInGroup={item.isFirstInGroup}
                          isLastInGroup={item.isLastInGroup}
                          showTimestampRow={item.showTimestampRow}
                          showSenderName={activeConversation.kind === 'group'}
                          isChannelPost={activeConversation.kind === 'channel'}
                          currentUserId={currentUser.id}
                          doubleTapReaction={doubleTapReaction}
                          searchHighlight={
                            isInChatSearchOpen ? inChatSearchQuery : ''
                          }
                          isHighlighted={isMatchHighlighted}
                          isSelectionMode={isSelectionMode}
                          isSelected={selectedMsgIds.includes(item.message.id)}
                          isContextMenuOpen={
                            openContextMenuMsgId === item.message.id
                          }
                          activeAudioPlayback={audioPlayback}
                          onOpenContextMenu={(id) =>
                            setOpenContextMenuMsgId(
                              openContextMenuMsgId === id ? null : id
                            )
                          }
                          onCloseContextMenu={() => setOpenContextMenuMsgId(null)}
                          onToggleSelect={(id) =>
                            setSelectedMsgIds((prev) =>
                              prev.includes(id)
                                ? prev.filter((x) => x !== id)
                                : [...prev, id]
                            )
                          }
                          onVotePoll={handleVotePoll}
                          onToggleReaction={handleToggleReaction}
                          onSwipeReply={handleSwipeReply}
                          onOpenLightbox={(url, title, viewOnceMessageId) =>
                            setLightboxMedia({ url, title, viewOnceMessageId })
                          }
                          onOpenDocument={(att) => setActiveDocViewer(att)}
                          onOpenVideoModal={(att) => setActiveVideoModal(att)}
                          onConsumeViewOnce={(msgId) => {
                            setMessagesByConv((prev) =>
                              markViewOnceConsumedInState(
                                prev,
                                activeConversation.id,
                                msgId
                              )
                            );
                          }}
                          onPlayAudio={(msg, sec) => handlePlayAudio(msg, sec)}
                          onSeekAudio={handleSeekAudio}
                          onCycleAudioSpeed={handleCycleAudioSpeed}
                          onOpenChannelComments={(msg) =>
                            setChannelCommentsMsgId(msg.id)
                          }
                          onOpenChannelStats={(msg) =>
                            setChannelStatsMsgId(msg.id)
                          }
                        />
                      );
                    })}

                    {/* Typing Indicator Bubble */}
                    <AnimatePresence>
                      {activityByConv[activeConversation.id] === 'typing' && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.94 }}
                          className="mt-3 flex items-center"
                        >
                          <div className="lg-bubble-received inline-flex items-center gap-1.5 rounded-[20px] rounded-bl-[6px] px-4 py-3">
                            <span className="vesper-typing-dot h-1.5 w-1.5 rounded-full bg-zinc-600 dark:bg-zinc-200" />
                            <span className="vesper-typing-dot h-1.5 w-1.5 rounded-full bg-zinc-600 dark:bg-zinc-200 [animation-delay:0.15s]" />
                            <span className="vesper-typing-dot h-1.5 w-1.5 rounded-full bg-zinc-600 dark:bg-zinc-200 [animation-delay:0.3s]" />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="h-3" />
                  </motion.div>
                )}
              </div>

              {/* Floating Scroll-to-Bottom Glass Button */}
              <AnimatePresence>
                {isScrolledUp && !isSelectionMode && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, scale: 0.82, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.82, y: 10 }}
                    whileHover={{ scale: 1.07, y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    transition={{ type: 'spring', stiffness: 440, damping: 28 }}
                    onClick={() => {
                      scrollContainerRef.current?.scrollTo({
                        top: scrollContainerRef.current.scrollHeight,
                        behavior: 'smooth',
                      });
                    }}
                    aria-label="Scroll to latest messages"
                    className="lg-crystal-control absolute bottom-24 right-4 sm:right-5 z-20 flex h-10 w-10 items-center justify-center rounded-full text-zinc-800 hover:text-zinc-950 dark:text-zinc-100 dark:hover:text-white md:bottom-26 md:right-7"
                  >
                    <ArrowDown className="h-4 w-4 stroke-[2]" />
                  </motion.button>
                )}
              </AnimatePresence>

              {/* Multi-Select Action Bar OR Message Composer */}
              {isSelectionMode ? (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3 pb-3 md:px-5 md:pb-4">
                  <div className="pointer-events-auto lg-composer-dock mx-auto flex max-w-4xl items-center justify-between gap-3 rounded-[26px] px-4 py-3">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsSelectionMode(false);
                          setSelectedMsgIds([]);
                        }}
                        aria-label="Cancel selection"
                        className="lg-crystal-control flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <span className="font-display text-sm font-semibold text-zinc-900 dark:text-white">
                        {selectedMsgIds.length} selected
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={selectedMsgIds.length === 0}
                        onClick={() => {
                          const msgs = activeMessages.filter((m) =>
                            selectedMsgIds.includes(m.id)
                          );
                          if (msgs.length > 0) setForwardMessagesList(msgs);
                        }}
                        className="lg-crystal-control inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-zinc-900 disabled:opacity-40 dark:text-white"
                      >
                        <Forward className="h-3.5 w-3.5" />
                        <span>Forward</span>
                      </button>
                      <button
                        type="button"
                        disabled={selectedMsgIds.length === 0}
                        onClick={() =>
                          setDeleteDialog({
                            mode: 'delete-messages',
                            convId: activeConversation.id,
                            messageIds: selectedMsgIds,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 dark:bg-white dark:text-black"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <MessageComposer
                  conversationId={activeConversation.id}
                  isThreadVisible={mobileThreadOpen}
                  draft={activeConversation.draft ?? ''}
                  replyTo={replyTo}
                  editingMessage={editingMessage}
                  recipientName={activeConversation.participant.name}
                  isBlocked={activeConversation.isBlocked}
                  isOffline={isOffline}
                  slowModeRemainingSeconds={slowModeRemainingSeconds}
                  scheduledMessages={scheduledMessages.filter(
                    (s) => s.conversationId === activeConversation.id
                  )}
                  uploadQueue={uploadQueue.filter(
                    (u) => u.conversationId === activeConversation.id
                  )}
                  onDraftChange={handleDraftChange}
                  onCancelReply={() => setReplyTo(null)}
                  onCancelEdit={() => setEditingMessage(null)}
                  onSaveEdit={handleSaveEdit}
                  onSendMessage={handleSendMessage}
                  onOpenSchedulePicker={(payload) => setScheduleDraftRequest(payload)}
                  onOpenScheduledWindow={() => setIsScheduledWindowOpen(true)}
                  onOpenPhotoEditor={(url, name) => setPhotoEditorDraft({ url, name })}
                  onEnqueueFiles={handleEnqueueFiles}
                  onCancelUpload={(id) => {
                    setUploadQueue((prev) => prev.filter((u) => u.id !== id));
                    setActivityByConv((prev) =>
                      (prev[activeConversation.id] ?? null) === null
                        ? prev
                        : { ...prev, [activeConversation.id]: null }
                    );
                  }}
                  onTogglePauseUpload={(id) =>
                    setUploadQueue((prev) =>
                      prev.map((u) =>
                        u.id === id ? { ...u, isPaused: !u.isPaused } : u
                      )
                    )
                  }
                  onRecordingActivityChange={handleComposerRecordingActivity}
                  onUnblock={() =>
                    setConversations((prev) =>
                      prev.map((c) =>
                        c.id === activeConversation.id
                          ? { ...c, isBlocked: false }
                          : c
                      )
                    )
                  }
                />
              )}

              {/* Centered Safe-Zone Message Actions Menu (Always Between Pinned/Header and Composer) */}
              <AnimatePresence>
                {activeContextMessage && (
                  <>
                    <motion.div
                      key="msg-context-scrim"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      onClick={() => setOpenContextMenuMsgId(null)}
                      aria-hidden="true"
                      className="absolute inset-0 z-30 bg-black/18 backdrop-blur-[2px] dark:bg-black/42"
                    />

                    <div
                      className={`pointer-events-none absolute inset-x-0 z-30 flex items-center justify-center px-4 ${contextSafeTopClass} bottom-24 md:bottom-28`}
                    >
                      <motion.div
                        key={`msg-context-${activeContextMessage.id}`}
                        initial={{ opacity: 0, scale: 0.92, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: 6 }}
                        transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                        onClick={(e) => e.stopPropagation()}
                        role="menu"
                        aria-label="Message actions"
                        className="lg-popover lg-scroll pointer-events-auto w-full max-w-[284px] max-h-full overflow-y-auto rounded-[24px] p-2"
                      >
                        {/* Selected Message Mini Preview */}
                        <div className="mb-1.5 rounded-2xl border border-white/60 bg-white/45 px-3 py-1.5 text-[11.5px] text-zinc-700 dark:border-white/10 dark:bg-white/[0.05] dark:text-zinc-300">
                          <div className="truncate font-medium">
                            {activeContextMessage.text ||
                              activeContextMessage.attachment?.title ||
                              'Attachment'}
                          </div>
                        </div>

                        {/* Quick Reaction Strip */}
                        <div className="mb-1 flex items-center justify-between rounded-2xl border border-white/60 bg-black/[0.04] px-1.5 py-1 dark:border-white/10 dark:bg-white/[0.05]">
                          {QUICK_REACTIONS.map((symbol) => (
                            <button
                              key={symbol}
                              type="button"
                              onClick={() => {
                                handleToggleReaction(
                                  activeContextMessage.id,
                                  symbol
                                );
                                setOpenContextMenuMsgId(null);
                              }}
                              aria-label={`React with ${symbol}`}
                              className="flex h-9 w-9 items-center justify-center rounded-full text-sm text-zinc-900 transition-transform hover:scale-115 hover:bg-black/10 active:scale-95 dark:text-zinc-100 dark:hover:bg-white/14"
                            >
                              {symbol}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            const senderName =
                              activeContextMessage.senderId === currentUser.id
                                ? currentUser.name
                                : activeContextMessage.senderName ??
                                  activeConversation.participant.name;
                            setEditingMessage(null);
                            setReplyTo({
                              messageId: activeContextMessage.id,
                              senderName,
                              previewText:
                                activeContextMessage.text ||
                                activeContextMessage.attachment?.title ||
                                'Attachment',
                            });
                            setOpenContextMenuMsgId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Reply className="h-3.5 w-3.5 stroke-[1.7]" />
                          <span>Reply</span>
                        </button>

                        {activeContextMessage.senderId === currentUser.id &&
                          !activeContextMessage.attachment &&
                          Boolean(activeContextMessage.text.trim()) && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setReplyTo(null);
                                setEditingMessage(activeContextMessage);
                                setOpenContextMenuMsgId(null);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <Pencil className="h-3.5 w-3.5 stroke-[1.7]" />
                              <span>Edit</span>
                            </button>
                          )}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            handleTogglePinMessage(activeContextMessage.id);
                            setOpenContextMenuMsgId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          {activeContextMessage.isPinned ? (
                            <PinOff className="h-3.5 w-3.5 stroke-[1.7]" />
                          ) : (
                            <Pin className="h-3.5 w-3.5 stroke-[1.7]" />
                          )}
                          <span>
                            {activeContextMessage.isPinned
                              ? 'Unpin message'
                              : 'Pin message'}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setForwardMessagesList([activeContextMessage]);
                            setOpenContextMenuMsgId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Forward className="h-3.5 w-3.5 stroke-[1.7]" />
                          <span>Forward</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            handleSaveToVault(activeContextMessage);
                            setOpenContextMenuMsgId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Bookmark className="h-3.5 w-3.5 stroke-[1.7]" />
                          <span>Save to Vault</span>
                        </button>

                        {activeContextMessage.text && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              void navigator.clipboard
                                ?.writeText(activeContextMessage.text)
                                .then(() => showToast('Copied to clipboard'))
                                .catch(() => {});
                              setOpenContextMenuMsgId(null);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5 stroke-[1.7]" />
                            <span>Copy text</span>
                          </button>
                        )}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsSelectionMode(true);
                            setSelectedMsgIds([activeContextMessage.id]);
                            setOpenContextMenuMsgId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:bg-black/[0.06] dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.7]" />
                          <span>Select</span>
                        </button>

                        <div
                          aria-hidden="true"
                          className="my-1 h-px bg-black/[0.07] dark:bg-white/10"
                        />

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setDeleteDialog({
                              mode: 'delete-messages',
                              convId: activeConversation.id,
                              messageIds: [activeContextMessage.id],
                            });
                            setOpenContextMenuMsgId(null);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-black/[0.08] dark:text-white dark:hover:bg-white/14"
                        >
                          <Trash2 className="h-3.5 w-3.5 stroke-[1.8]" />
                          <span>Delete</span>
                        </button>
                      </motion.div>
                    </div>
                  </>
                )}
              </AnimatePresence>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <div className="lg-crystal-control mb-4 flex h-16 w-16 items-center justify-center rounded-3xl text-zinc-600 dark:text-zinc-300">
                <MessageSquare className="h-7 w-7 stroke-[1.5]" />
              </div>
              <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-white">
                Select a conversation
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">
                Choose a thread from the sidebar or start a new studio conversation.
              </p>
              <button
                type="button"
                onClick={() => setIsNewMessageOpen(true)}
                className="mt-5 rounded-full bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white shadow-md transition-transform active:scale-95 dark:bg-white dark:text-black dark:shadow-[0_0_24px_rgba(255,255,255,0.25)]"
              >
                New Message
              </button>
            </div>
          )}
        </main>

        {/* Backdrop Scrim for Slide-Over Inspector on Tablet/Mobile */}
        <AnimatePresence>
          {isInspectorOpen && activeConversation && (
            <motion.div
              key="inspector-scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsInspectorOpen(false)}
              aria-hidden="true"
              className="fixed inset-0 z-30 bg-black/35 backdrop-blur-sm dark:bg-black/55 xl:hidden"
            />
          )}
        </AnimatePresence>

        {/* Right Contact / Group / Channel Inspector Glass Drawer */}
        <AnimatePresence>
          {isInspectorOpen && activeConversation && (
            <ContactInspectorDrawer
              key={`inspector-${activeConversation.id}`}
              conversation={activeConversation}
              messages={activeMessages}
              directoryContacts={allKnownContacts}
              onClose={() => setIsInspectorOpen(false)}
              onTogglePin={() =>
                setConversations((prev) =>
                  togglePinConversation(prev, activeConversation.id)
                )
              }
              onToggleMute={() =>
                setConversations((prev) =>
                  toggleMuteConversation(prev, activeConversation.id)
                )
              }
              onToggleBlock={() =>
                setConversations((prev) =>
                  prev.map((c) =>
                    c.id === activeConversation.id
                      ? { ...c, isBlocked: !c.isBlocked }
                      : c
                  )
                )
              }
              onOpenSearch={() => setIsInChatSearchOpen(true)}
              onStartCall={(mode) =>
                setActiveCall({
                  convId: activeConversation.id,
                  participant: activeConversation.participant,
                  mode,
                  direction: 'outgoing',
                })
              }
              onOpenLightbox={(url, title) => setLightboxMedia({ url, title })}
              onOpenDocument={(att) => setActiveDocViewer(att)}
              onJumpToMessage={(msgId) =>
                handleJumpToMessage(activeConversation.id, msgId)
              }
              onClearHistory={() =>
                setDeleteDialog({
                  mode: 'clear-chat',
                  convId: activeConversation.id,
                })
              }
              onUpdateMemberRole={handleUpdateMemberRole}
              onUpdateMemberPermissions={handleUpdateMemberPermissions}
              onAddMember={handleAddMember}
              onRemoveMember={handleRemoveMember}
              onUpdateEntityInfo={handleUpdateEntityInfo}
              onApproveJoinRequest={handleApproveJoinRequest}
              onDeclineJoinRequest={handleDeclineJoinRequest}
              onSimulateJoinRequest={handleSimulateJoinRequest}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Dedicated Telegram-Style Global Search Window */}
      <AnimatePresence>
        {isGlobalSearchOpen && (
          <SearchModal
            conversations={conversations}
            messagesByConv={messagesByConv}
            onSelectConversation={handleSelectConversation}
            onSelectHit={(convId, msgId) => handleJumpToMessage(convId, msgId)}
            onClose={() => setIsGlobalSearchOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Create Group / Channel Modal */}
      <AnimatePresence>
        {createEntityKind && (
          <CreateEntityModal
            initialKind={createEntityKind}
            currentUser={currentUser}
            contacts={allKnownContacts}
            onCreate={handleCreateEntity}
            onClose={() => setCreateEntityKind(null)}
          />
        )}
      </AnimatePresence>

      {/* Other Glass Modals */}
      <AnimatePresence>
        {isNewMessageOpen && (
          <NewMessageModal
            contacts={allKnownContacts}
            onClose={() => setIsNewMessageOpen(false)}
            onSelectContact={handleStartConversationWithContact}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {lightboxMedia && (
          <LightboxModal
            url={lightboxMedia.url}
            title={lightboxMedia.title}
            onClose={() => {
              if (lightboxMedia.viewOnceMessageId && activeConvId) {
                setMessagesByConv((prev) =>
                  markViewOnceConsumedInState(
                    prev,
                    activeConvId,
                    lightboxMedia.viewOnceMessageId!
                  )
                );
                showToast('View-Once media cleared');
              }
              setLightboxMedia(null);
            }}
          />
        )}
      </AnimatePresence>

      {/* Built-in Photo Studio Editor Modal */}
      <AnimatePresence>
        {photoEditorDraft && activeConversation && (
          <PhotoEditorModal
            fileUrl={photoEditorDraft.url}
            fileName={photoEditorDraft.name}
            onSend={(editedUrl, options) => {
              dispatchMessageToConv(activeConversation.id, {
                text: options.caption,
                replyTo: replyTo ?? undefined,
                attachment: {
                  id: `att-photo-${Date.now()}`,
                  type: 'image',
                  title: photoEditorDraft.name,
                  subtitle: `${options.quality === 'original' ? 'RAW 4K Original' : 'Compressed'} · Studio Edit`,
                  url: editedUrl,
                  quality: options.quality,
                  isViewOnce: options.isViewOnce,
                  isSpoiler: options.isSpoiler,
                },
              });
              setReplyTo(null);
              setPhotoEditorDraft(null);
            }}
            onClose={() => setPhotoEditorDraft(null)}
          />
        )}
      </AnimatePresence>

      {/* In-App Document / Code / Markdown Viewer */}
      <AnimatePresence>
        {activeDocViewer && (
          <DocumentViewerModal
            attachment={activeDocViewer}
            onClose={() => setActiveDocViewer(null)}
          />
        )}
      </AnimatePresence>

      {/* Interactive Video Player Modal (Double-Tap +/-10s & Hold 2x) */}
      <AnimatePresence>
        {activeVideoModal && (
          <VideoPlayerModal
            title={activeVideoModal.title ?? 'Circular Video Note'}
            durationSeconds={activeVideoModal.durationSeconds ?? 14}
            isCircular={activeVideoModal.type === 'video-note'}
            url={activeVideoModal.url}
            onClose={() => setActiveVideoModal(null)}
          />
        )}
      </AnimatePresence>

      {/* Channel Comments Discussion Modal */}
      <AnimatePresence>
        {channelCommentsMsg && activeConversation && (
          <ChannelCommentsModal
            message={channelCommentsMsg}
            channelName={activeConversation.participant.name}
            currentUser={currentUser}
            onAddComment={(text) => {
              setMessagesByConv((prev) =>
                addChannelCommentInState(
                  prev,
                  activeConversation.id,
                  channelCommentsMsg.id,
                  {
                    id: `cmt-${Date.now()}`,
                    senderName: currentUser.name,
                    senderInitials: currentUser.initials,
                    text,
                    timestamp: Date.now(),
                  }
                )
              );
            }}
            onClose={() => setChannelCommentsMsgId(null)}
          />
        )}
      </AnimatePresence>

      {/* Channel Post Reach & Statistics Modal */}
      <AnimatePresence>
        {channelStatsMsg && activeConversation && (
          <ChannelStatsModal
            message={channelStatsMsg}
            channelName={activeConversation.participant.name}
            onClose={() => setChannelStatsMsgId(null)}
          />
        )}
      </AnimatePresence>

      {/* All Pinned Messages Window */}
      <AnimatePresence>
        {isPinnedModalOpen && activeConversation && (
          <PinnedMessagesModal
            messages={pinnedMessages}
            onJumpTo={(msgId) => handleJumpToMessage(activeConversation.id, msgId)}
            onUnpin={handleTogglePinMessage}
            onClose={() => setIsPinnedModalOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Schedule Call / Voice Event Modal */}
      <AnimatePresence>
        {isScheduleCallOpen && activeConversation && (
          <ScheduleCallModal
            conversationName={activeConversation.participant.name}
            onConfirm={(title, mode, startsAt) => {
              setScheduledCalls((prev) => [
                ...prev,
                {
                  id: `scall-${Date.now()}`,
                  conversationId: activeConversation.id,
                  title,
                  mode,
                  startsAt,
                  reminderSet: true,
                },
              ]);
              setIsScheduleCallOpen(false);
              showToast(`Scheduled ${mode} call · ${formatScheduledDateTime(startsAt)}`);
            }}
            onClose={() => setIsScheduleCallOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeCall && (
          <GlassCallModal
            participant={activeCall.participant}
            mode={activeCall.mode}
            direction={activeCall.direction}
            onEndCall={handleEndCall}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {forwardMessagesList && (
          <ForwardModal
            conversations={conversations}
            count={forwardMessagesList.length}
            onSelectTarget={handleForwardToTarget}
            onClose={() => setForwardMessagesList(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteDialog && (
          <DeleteConfirmModal
            mode={deleteDialog.mode}
            targetName={deleteDialogTargetName}
            count={deleteDialog.messageIds?.length ?? 1}
            onConfirm={handleConfirmDelete}
            onClose={() => setDeleteDialog(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {scheduleDraftRequest && activeConversation && (
          <SchedulePickerModal
            mode="create"
            recipientName={activeConversation.participant.name}
            previewText={
              scheduleDraftRequest.text ||
              scheduleDraftRequest.attachment?.title ||
              'Attachment'
            }
            onConfirm={(deliverAt, isSilent) => {
              handleScheduleMessage({
                text: scheduleDraftRequest.text,
                attachment: scheduleDraftRequest.attachment,
                isSilent,
                deliverAt,
              });
              scheduleDraftRequest.onScheduledClear?.();
              setScheduleDraftRequest(null);
            }}
            onClose={() => setScheduleDraftRequest(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isScheduledWindowOpen && activeConversation && (
          <ScheduledMessagesModal
            recipientName={activeConversation.participant.name}
            scheduledMessages={scheduledMessages.filter(
              (s) => s.conversationId === activeConversation.id
            )}
            onEditText={(id, newText) => {
              setScheduledMessages((prev) =>
                updateScheduledMessageInState(prev, id, { text: newText })
              );
              showToast('Scheduled message updated');
            }}
            onReschedule={(id, deliverAt, isSilent) => {
              setScheduledMessages((prev) =>
                updateScheduledMessageInState(prev, id, { deliverAt, isSilent })
              );
              showToast(`Rescheduled · ${formatScheduledDateTime(deliverAt)}`);
            }}
            onSendNow={(id) => {
              const target = scheduledMessages.find((s) => s.id === id);
              if (!target) return;
              setScheduledMessages((prev) => prev.filter((s) => s.id !== id));
              dispatchMessageToConv(target.conversationId, {
                text: target.text,
                attachment: target.attachment,
                isSilent: target.isSilent,
                replyTo: target.replyTo,
              });
            }}
            onDelete={(id) => {
              setScheduledMessages((prev) => prev.filter((s) => s.id !== id));
              showToast('Scheduled message deleted');
            }}
            onClose={() => setIsScheduledWindowOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSettingsOpen && (
          <MyProfileSettingsModal
            currentUser={currentUser}
            themeMode={themeMode}
            backdropBlur={backdropBlur}
            doubleTapReaction={doubleTapReaction}
            densityMode={densityMode}
            isOffline={isOffline}
            onUpdateProfile={(next) => {
              setCurrentUser(next);
              showToast('Profile updated');
            }}
            onSelectTheme={setThemeMode}
            onChangeBackdropBlur={(val) => setBackdropBlur(clampBackdropBlur(val))}
            onChangeDoubleTapReaction={(sym) => {
              setDoubleTapReaction(sym);
              showToast(`Double-tap reaction set to ${sym}`);
            }}
            onChangeDensityMode={(mode) => {
              setDensityMode(mode);
              showToast(`List density: ${mode}`);
            }}
            onToggleOffline={() => {
              if (isOffline) {
                setIsOffline(false);
                setMessagesByConv((prev) => {
                  const res = flushQueuedMessagesInState(prev);
                  showToast(
                    res.changed
                      ? 'Back online · queued messages sent'
                      : 'Back online'
                  );
                  return res.messagesByConv;
                });
              } else {
                setIsOffline(true);
                showToast('Simulated offline mode enabled');
              }
            }}
            onResetDemo={handleResetDemo}
            onClose={() => setIsSettingsOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
