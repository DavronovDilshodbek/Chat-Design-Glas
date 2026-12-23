import type {
  AdminLogEntry,
  AdminPermissions,
  CallEventInfo,
  ChannelComment,
  Conversation,
  ConversationKind,
  FilterTab,
  GlobalSearchCategory,
  GroupMember,
  MemberRole,
  Message,
  MessageRenderItem,
  ScheduledMessage,
  SearchHit,
  SendMessagePayload,
  UserProfile,
} from '../types/messenger';

export const DEFAULT_OWNER_PERMISSIONS: AdminPermissions = {
  canChangeInfo: true,
  canDeleteMessages: true,
  canPinMessages: true,
  canManageCalls: true,
  canInviteUsers: true,
  canPostMessages: true,
};

export const DEFAULT_ADMIN_PERMISSIONS: AdminPermissions = {
  canChangeInfo: true,
  canDeleteMessages: true,
  canPinMessages: true,
  canManageCalls: true,
  canInviteUsers: true,
  canPostMessages: true,
};

export const DEFAULT_MEMBER_PERMISSIONS: AdminPermissions = {
  canChangeInfo: false,
  canDeleteMessages: false,
  canPinMessages: false,
  canManageCalls: false,
  canInviteUsers: true,
  canPostMessages: true,
};

export function formatMessageTime(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatConversationTimestamp(
  timestamp: number,
  nowTimestamp: number = Date.now()
): string {
  const date = new Date(timestamp);
  const now = new Date(nowTimestamp);

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;

  if (timestamp >= startOfToday) {
    return formatMessageTime(timestamp);
  }
  if (timestamp >= startOfYesterday) {
    return 'Yesterday';
  }
  const diffDays = Math.floor((startOfToday - timestamp) / 86_400_000);
  if (diffDays < 6) {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateSeparator(
  timestamp: number,
  nowTimestamp: number = Date.now()
): string {
  const date = new Date(timestamp);
  const now = new Date(nowTimestamp);

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;

  if (timestamp >= startOfToday) {
    return 'Today';
  }
  if (timestamp >= startOfYesterday) {
    return 'Yesterday';
  }
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatCallEventLabel(callEvent: CallEventInfo): string {
  const dir =
    callEvent.direction === 'incoming'
      ? 'Incoming'
      : callEvent.direction === 'outgoing'
        ? 'Outgoing'
        : '';
  const kind = callEvent.mode === 'video' ? 'Video Call' : 'Audio Call';
  const prefix = dir ? `${dir} ${kind}` : kind;

  if (callEvent.status === 'declined') {
    return `${prefix} · Declined`;
  }
  if (callEvent.status === 'missed') {
    return `${prefix} · Missed`;
  }
  if (callEvent.status === 'cancelled' || callEvent.durationSeconds <= 0) {
    return `${prefix} · Cancelled`;
  }
  return `${prefix} · ${formatDuration(callEvent.durationSeconds)}`;
}

export function filterAndSortConversations(
  conversations: Conversation[],
  query: string,
  filterTab: FilterTab,
  messagesByConv?: Record<string, Message[]>
): Conversation[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = conversations.filter((conv) => {
    const archived = Boolean(conv.isArchived);
    if (filterTab === 'archived') {
      if (!archived) return false;
    } else if (archived && !normalizedQuery) {
      return false;
    }

    if (filterTab === 'unread' && conv.unreadCount === 0) {
      return false;
    }
    if (filterTab === 'pinned' && !conv.isPinned) {
      return false;
    }
    if (filterTab === 'channels' && conv.kind !== 'channel') {
      return false;
    }
    if (filterTab === 'personal') {
      const isPersonal =
        conv.folder === 'personal' || (!conv.folder && (conv.kind ?? 'direct') === 'direct');
      if (!isPersonal) return false;
    }
    if (filterTab === 'work') {
      const isWork = conv.folder === 'work' || (!conv.folder && conv.kind === 'group');
      if (!isWork) return false;
    }
    if (!normalizedQuery) {
      return true;
    }

    const nameMatch = conv.participant.name.toLowerCase().includes(normalizedQuery);
    const roleMatch = conv.participant.role.toLowerCase().includes(normalizedQuery);
    const previewMatch = conv.lastMessagePreview.toLowerCase().includes(normalizedQuery);

    if (nameMatch || roleMatch || previewMatch) {
      return true;
    }

    if (messagesByConv && messagesByConv[conv.id]) {
      return messagesByConv[conv.id].some((m) =>
        m.text.toLowerCase().includes(normalizedQuery)
      );
    }

    return false;
  });

  return [...filtered].sort((a, b) => {
    if (a.isPinned !== b.isPinned) {
      return a.isPinned ? -1 : 1;
    }
    return b.lastMessageTime - a.lastMessageTime;
  });
}

export function groupMessagesWithDateSeparators(
  messages: Message[],
  nowTimestamp: number = Date.now(),
  unreadCount: number = 0
): MessageRenderItem[] {
  if (messages.length === 0) {
    return [];
  }

  const sorted = [...messages].sort((a, b) => a.timestamp - b.timestamp);
  let unreadStartIndex = -1;
  if (unreadCount > 0) {
    let remaining = unreadCount;
    for (let idx = sorted.length - 1; idx >= 0; idx--) {
      if (sorted[idx].senderId !== 'me') {
        unreadStartIndex = idx;
        remaining -= 1;
        if (remaining <= 0) break;
      }
    }
    if (unreadStartIndex === -1) {
      unreadStartIndex = Math.max(0, sorted.length - unreadCount);
    }
  }
  const items: MessageRenderItem[] = [];
  const FIVE_MINUTES_MS = 5 * 60 * 1000;

  let lastDayKey = '';

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    const prev = i > 0 ? sorted[i - 1] : null;
    const next = i < sorted.length - 1 ? sorted[i + 1] : null;

    const d = new Date(current.timestamp);
    const dayKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

    if (dayKey !== lastDayKey) {
      items.push({
        kind: 'date-separator',
        id: `sep-${dayKey}-${current.id}`,
        label: formatDateSeparator(current.timestamp, nowTimestamp),
        timestamp: current.timestamp,
      });
      lastDayKey = dayKey;
    }

    if (i === unreadStartIndex && unreadCount > 0) {
      items.push({
        kind: 'unread-separator',
        id: `unread-sep-${current.id}`,
        count: unreadCount,
      });
    }

    if (current.kind === 'call-event' || current.kind === 'system-event') {
      items.push({
        kind: 'call-event',
        id: current.id,
        message: current,
      });
      continue;
    }

    const sameDayAsPrev =
      prev !== null &&
      prev.kind !== 'call-event' &&
      prev.kind !== 'system-event' &&
      (() => {
        const pd = new Date(prev.timestamp);
        return `${pd.getFullYear()}-${pd.getMonth()}-${pd.getDate()}` === dayKey;
      })();

    const sameDayAsNext =
      next !== null &&
      next.kind !== 'call-event' &&
      next.kind !== 'system-event' &&
      (() => {
        const nd = new Date(next.timestamp);
        return `${nd.getFullYear()}-${nd.getMonth()}-${nd.getDate()}` === dayKey;
      })();

    const isFirstInGroup =
      !prev ||
      !sameDayAsPrev ||
      prev.senderId !== current.senderId ||
      current.timestamp - prev.timestamp > FIVE_MINUTES_MS;

    const isLastInGroup =
      !next ||
      !sameDayAsNext ||
      next.senderId !== current.senderId ||
      next.timestamp - current.timestamp > FIVE_MINUTES_MS;

    items.push({
      kind: 'message',
      id: current.id,
      message: current,
      isFirstInGroup,
      isLastInGroup,
      showTimestampRow: isLastInGroup,
    });
  }

  return items;
}

export function buildPreviewText(payload: {
  text: string;
  attachment?: Message['attachment'];
  callEvent?: CallEventInfo;
}): string {
  if (payload.callEvent) {
    return formatCallEventLabel(payload.callEvent);
  }
  const trimmed = payload.text.trim();
  if (trimmed) {
    return trimmed;
  }
  if (!payload.attachment) {
    return '';
  }
  switch (payload.attachment.type) {
    case 'image':
      return payload.attachment.isViewOnce ? 'View-Once Photo' : 'Photo attachment';
    case 'audio':
      if (payload.attachment.isMusicTrack) {
        return `${payload.attachment.artist ? `${payload.attachment.artist} — ` : ''}${payload.attachment.title ?? 'Audio Track'}`;
      }
      return payload.attachment.isViewOnce
        ? 'View-Once Voice Note'
        : `Voice Note (${formatDuration(payload.attachment.durationSeconds ?? 0)})`;
    case 'video-note':
      return `Video Message (${formatDuration(payload.attachment.durationSeconds ?? 0)})`;
    case 'gif':
      return `GIF: ${payload.attachment.title ?? 'Loop'}`;
    case 'location':
      return `Location: ${payload.attachment.title ?? 'Pinned spot'}`;
    case 'contact':
      return `Contact: ${payload.attachment.title ?? 'Shared card'}`;
    case 'poll':
      return `Poll: ${payload.attachment.poll?.question ?? payload.attachment.title ?? 'Vote'}`;
    case 'file':
      return `Document: ${payload.attachment.title ?? 'File'}`;
    default:
      return 'Attachment';
  }
}

export function sendMessageToState(
  conversations: Conversation[],
  messagesByConv: Record<string, Message[]>,
  convId: string,
  payload: SendMessagePayload,
  messageId: string
): {
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
  createdMessage: Message;
} {
  const newMessage: Message = {
    id: messageId,
    conversationId: convId,
    senderId: payload.senderId,
    senderName: payload.senderName,
    text: payload.text.trim(),
    timestamp: payload.timestamp,
    status: payload.status ?? 'delivered',
    reactions: [],
    replyTo: payload.replyTo,
    attachment: payload.attachment,
    forwardedFrom: payload.forwardedFrom,
    isSilent: payload.isSilent,
    expiresAt: payload.expiresAt,
    kind: 'standard',
  };

  const existing = messagesByConv[convId] ?? [];
  const nextMessages = [...existing, newMessage];
  const preview = buildPreviewText({
    text: newMessage.text,
    attachment: newMessage.attachment,
  });

  const nextConversations = conversations.map((conv) => {
    if (conv.id !== convId) {
      return conv;
    }
    return {
      ...conv,
      lastMessagePreview: preview,
      lastMessageTime: payload.timestamp,
      lastMessageSenderId: payload.senderId,
      draft: undefined,
    };
  });

  return {
    conversations: nextConversations,
    messagesByConv: {
      ...messagesByConv,
      [convId]: nextMessages,
    },
    createdMessage: newMessage,
  };
}

export function addCallEventMessage(
  conversations: Conversation[],
  messagesByConv: Record<string, Message[]>,
  convId: string,
  callEvent: CallEventInfo,
  senderId: string,
  timestamp: number,
  messageId: string
): {
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
  createdMessage: Message;
} {
  const label = formatCallEventLabel(callEvent);
  const newMessage: Message = {
    id: messageId,
    conversationId: convId,
    senderId,
    text: label,
    timestamp,
    status: 'read',
    reactions: [],
    kind: 'call-event',
    callEvent,
  };

  const existing = messagesByConv[convId] ?? [];
  const nextMessages = [...existing, newMessage];

  const nextConversations = conversations.map((conv) =>
    conv.id === convId
      ? {
          ...conv,
          lastMessagePreview: label,
          lastMessageTime: timestamp,
          lastMessageSenderId: senderId,
        }
      : conv
  );

  return {
    conversations: nextConversations,
    messagesByConv: {
      ...messagesByConv,
      [convId]: nextMessages,
    },
    createdMessage: newMessage,
  };
}

export function editMessageInState(
  conversations: Conversation[],
  messagesByConv: Record<string, Message[]>,
  convId: string,
  messageId: string,
  newText: string
): {
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
} {
  const trimmed = newText.trim();
  const list = messagesByConv[convId] ?? [];
  if (!trimmed || list.length === 0) {
    return { conversations, messagesByConv };
  }

  const nextList = list.map((msg) =>
    msg.id === messageId
      ? { ...msg, text: trimmed, isEdited: true }
      : msg
  );

  const latest = nextList[nextList.length - 1];
  const nextConversations = conversations.map((conv) => {
    if (conv.id !== convId) return conv;
    if (latest && latest.id === messageId) {
      return {
        ...conv,
        lastMessagePreview: buildPreviewText({
          text: latest.text,
          attachment: latest.attachment,
          callEvent: latest.callEvent,
        }),
      };
    }
    return conv;
  });

  return {
    conversations: nextConversations,
    messagesByConv: {
      ...messagesByConv,
      [convId]: nextList,
    },
  };
}

export function togglePinMessageInState(
  messagesByConv: Record<string, Message[]>,
  convId: string,
  messageId: string
): Record<string, Message[]> {
  const list = messagesByConv[convId];
  if (!list) return messagesByConv;
  return {
    ...messagesByConv,
    [convId]: list.map((m) =>
      m.id === messageId ? { ...m, isPinned: !m.isPinned } : m
    ),
  };
}

export function forwardMessagesToConversation(
  conversations: Conversation[],
  messagesByConv: Record<string, Message[]>,
  targetConvId: string,
  sourceMessages: Message[],
  senderId: string,
  baseTimestamp: number,
  senderNameLookup: (msg: Message) => string,
  options?: { hideAuthor?: boolean; hideCaption?: boolean }
): {
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
} {
  if (sourceMessages.length === 0) {
    return { conversations, messagesByConv };
  }

  let nextConvs = conversations;
  let nextMsgs = messagesByConv;

  sourceMessages.forEach((src, index) => {
    const ts = baseTimestamp + index;
    const msgId = `fwd-${ts}-${index}-${Math.random().toString(36).slice(2, 5)}`;
    const nextText = options?.hideCaption && src.attachment ? '' : src.text;
    const nextForwardedFrom = options?.hideAuthor
      ? undefined
      : src.forwardedFrom ?? senderNameLookup(src);
    const res = sendMessageToState(
      nextConvs,
      nextMsgs,
      targetConvId,
      {
        senderId,
        text: nextText,
        timestamp: ts,
        attachment: src.attachment,
        forwardedFrom: nextForwardedFrom,
      },
      msgId
    );
    nextConvs = res.conversations;
    nextMsgs = res.messagesByConv;
  });

  return {
    conversations: nextConvs,
    messagesByConv: nextMsgs,
  };
}

export function toggleReactionOnMessage(
  messagesByConv: Record<string, Message[]>,
  convId: string,
  messageId: string,
  symbol: string,
  userId: string
): Record<string, Message[]> {
  const list = messagesByConv[convId];
  if (!list) {
    return messagesByConv;
  }

  const nextList = list.map((msg) => {
    if (msg.id !== messageId) {
      return msg;
    }

    const existingReaction = msg.reactions.find((r) => r.symbol === symbol);
    let nextReactions = msg.reactions;

    if (existingReaction) {
      const hasUser = existingReaction.userIds.includes(userId);
      const updatedUserIds = hasUser
        ? existingReaction.userIds.filter((id) => id !== userId)
        : [...existingReaction.userIds, userId];

      if (updatedUserIds.length === 0) {
        nextReactions = msg.reactions.filter((r) => r.symbol !== symbol);
      } else {
        nextReactions = msg.reactions.map((r) =>
          r.symbol === symbol ? { ...r, userIds: updatedUserIds } : r
        );
      }
    } else {
      nextReactions = [...msg.reactions, { symbol, userIds: [userId] }];
    }

    return {
      ...msg,
      reactions: nextReactions,
    };
  });

  return {
    ...messagesByConv,
    [convId]: nextList,
  };
}

export function voteOnPollMessage(
  messagesByConv: Record<string, Message[]>,
  convId: string,
  messageId: string,
  optionId: string,
  userId: string
): Record<string, Message[]> {
  const list = messagesByConv[convId];
  if (!list) return messagesByConv;

  return {
    ...messagesByConv,
    [convId]: list.map((msg) => {
      if (msg.id !== messageId || msg.attachment?.type !== 'poll' || !msg.attachment.poll) {
        return msg;
      }
      const allowMultiple = Boolean(msg.attachment.poll.isMultipleChoice);
      const nextOptions = msg.attachment.poll.options.map((opt) => {
        const filtered = opt.voterIds.filter((id) => id !== userId);
        if (opt.id !== optionId) {
          return allowMultiple ? opt : { ...opt, voterIds: filtered };
        }
        const alreadyVoted = opt.voterIds.includes(userId);
        return {
          ...opt,
          voterIds: alreadyVoted ? filtered : [...filtered, userId],
        };
      });
      return {
        ...msg,
        attachment: {
          ...msg.attachment,
          poll: {
            ...msg.attachment.poll,
            options: nextOptions,
          },
        },
      };
    }),
  };
}

export function deleteMessageFromState(
  conversations: Conversation[],
  messagesByConv: Record<string, Message[]>,
  convId: string,
  messageId: string
): {
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
} {
  return deleteMessagesBatch(conversations, messagesByConv, convId, [messageId]);
}

export function deleteMessagesBatch(
  conversations: Conversation[],
  messagesByConv: Record<string, Message[]>,
  convId: string,
  messageIds: string[]
): {
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
} {
  const idSet = new Set(messageIds);
  const list = messagesByConv[convId] ?? [];
  const nextList = list.filter((m) => !idSet.has(m.id));
  const latest = nextList[nextList.length - 1];

  const nextConversations = conversations.map((conv) => {
    if (conv.id !== convId) {
      return conv;
    }
    if (!latest) {
      return {
        ...conv,
        lastMessagePreview: 'No messages yet',
      };
    }
    return {
      ...conv,
      lastMessagePreview: buildPreviewText({
        text: latest.text,
        attachment: latest.attachment,
        callEvent: latest.callEvent,
      }),
      lastMessageTime: latest.timestamp,
      lastMessageSenderId: latest.senderId,
    };
  });

  return {
    conversations: nextConversations,
    messagesByConv: {
      ...messagesByConv,
      [convId]: nextList,
    },
  };
}

export function searchMessagesAcrossConversations(
  conversations: Conversation[],
  messagesByConv: Record<string, Message[]>,
  query: string,
  scopeConvId?: string | null,
  category: GlobalSearchCategory = 'all'
): SearchHit[] {
  const q = query.trim().toLowerCase();
  const isMediaCategory =
    category === 'media' || category === 'voice' || category === 'places';

  if (!q && !isMediaCategory) return [];

  const convMap = new Map(conversations.map((c) => [c.id, c]));
  const hits: SearchHit[] = [];

  const convIds = scopeConvId ? [scopeConvId] : conversations.map((c) => c.id);

  for (const convId of convIds) {
    const conv = convMap.get(convId);
    const list = messagesByConv[convId] ?? [];
    if (!conv) continue;

    if (category === 'groups' && conv.kind !== 'group' && conv.kind !== 'channel') {
      continue;
    }
    if (category === 'chats' && (conv.kind === 'group' || conv.kind === 'channel')) {
      continue;
    }

    for (const msg of list) {
      if (category === 'media' && msg.attachment?.type !== 'image') continue;
      if (category === 'voice' && msg.attachment?.type !== 'audio') continue;
      if (category === 'places' && msg.attachment?.type !== 'location') continue;

      if (!q) {
        hits.push({ message: msg, conversation: conv });
        continue;
      }

      const textMatch = msg.text.toLowerCase().includes(q);
      const attachmentMatch =
        msg.attachment?.title?.toLowerCase().includes(q) ||
        msg.attachment?.subtitle?.toLowerCase().includes(q) ||
        msg.attachment?.fileExtension?.toLowerCase().includes(q) ||
        msg.attachment?.coordinates?.toLowerCase().includes(q);
      const senderMatch = msg.senderName?.toLowerCase().includes(q);

      if (textMatch || attachmentMatch || senderMatch) {
        hits.push({ message: msg, conversation: conv });
      }
    }
  }

  return hits.sort((a, b) => b.message.timestamp - a.message.timestamp);
}

export function findNearestMatchIndex(
  matchCenters: number[],
  viewportCenter: number
): number {
  if (matchCenters.length === 0) return 0;
  let bestIdx = 0;
  let bestDist = Math.abs(matchCenters[0] - viewportCenter);
  for (let i = 1; i < matchCenters.length; i++) {
    const dist = Math.abs(matchCenters[i] - viewportCenter);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function pruneExpiredMessages(
  conversations: Conversation[],
  messagesByConv: Record<string, Message[]>,
  nowTimestamp: number = Date.now()
): {
  changed: boolean;
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
} {
  let changed = false;
  const nextMsgs: Record<string, Message[]> = {};
  const expiredConvIds = new Set<string>();

  for (const [convId, list] of Object.entries(messagesByConv)) {
    const filtered = list.filter(
      (m) => !m.expiresAt || m.expiresAt > nowTimestamp
    );
    if (filtered.length !== list.length) {
      changed = true;
      expiredConvIds.add(convId);
    }
    nextMsgs[convId] = filtered;
  }

  if (!changed) {
    return { changed: false, conversations, messagesByConv };
  }

  const nextConvs = conversations.map((conv) => {
    if (!expiredConvIds.has(conv.id)) return conv;
    const list = nextMsgs[conv.id] ?? [];
    const latest = list[list.length - 1];
    if (!latest) {
      return { ...conv, lastMessagePreview: 'Messages expired' };
    }
    return {
      ...conv,
      lastMessagePreview: buildPreviewText({
        text: latest.text,
        attachment: latest.attachment,
        callEvent: latest.callEvent,
      }),
      lastMessageTime: latest.timestamp,
      lastMessageSenderId: latest.senderId,
    };
  });

  return {
    changed: true,
    conversations: nextConvs,
    messagesByConv: nextMsgs,
  };
}

export function createGroupOrChannelConversation(params: {
  id: string;
  kind: Extract<ConversationKind, 'group' | 'channel'>;
  name: string;
  bio: string;
  isPublic: boolean;
  handleSlug?: string;
  owner: UserProfile;
  selectedMembers: UserProfile[];
  timestamp: number;
}): {
  conversation: Conversation;
  initialMessages: Message[];
} {
  const trimmedName = params.name.trim() || (params.kind === 'channel' ? 'Untitled Channel' : 'Untitled Group');
  const words = trimmedName.split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : trimmedName.slice(0, 2).toUpperCase();

  const slug =
    (params.handleSlug?.trim() || trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '_')).replace(
      /^_+|_+$/g,
      ''
    ) || 'studio_space';

  const ownerMember: GroupMember = {
    profile: params.owner,
    role: 'owner',
    title: 'Founder',
    permissions: { ...DEFAULT_OWNER_PERMISSIONS },
  };

  const otherMembers: GroupMember[] = params.selectedMembers
    .filter((p) => p.id !== params.owner.id)
    .map((profile) => ({
      profile,
      role: 'member',
      permissions: {
        ...DEFAULT_MEMBER_PERMISSIONS,
        canPostMessages: params.kind === 'group',
      },
    }));

  const members = [ownerMember, ...otherMembers];
  const subtitle =
    params.kind === 'channel'
      ? `${params.isPublic ? 'Public' : 'Private'} Channel · ${members.length} subscribers`
      : `${params.isPublic ? 'Public' : 'Private'} Group · ${members.length} members`;

  const introText =
    params.kind === 'channel'
      ? `Channel “${trimmedName}” created by ${params.owner.name}.`
      : `Group “${trimmedName}” created with ${members.length} members.`;

  const introMsg: Message = {
    id: `sys-${params.timestamp}-${Math.random().toString(36).slice(2, 6)}`,
    conversationId: params.id,
    senderId: params.owner.id,
    senderName: params.owner.name,
    text: introText,
    timestamp: params.timestamp,
    status: 'read',
    reactions: [],
    kind: 'standard',
  };

  const conversation: Conversation = {
    id: params.id,
    kind: params.kind,
    participant: {
      id: `entity-${params.id}`,
      name: trimmedName,
      handle: `@${slug}`,
      role: subtitle,
      initials,
      presence: 'online',
      lastSeenLabel:
        params.kind === 'channel'
          ? `${members.length} subscribers`
          : `${members.length} members`,
      bio:
        params.bio.trim() ||
        (params.kind === 'channel'
          ? 'Monochrome architectural & optical engineering broadcasts.'
          : 'Collaborative Liquid Glass workspace.'),
      location: params.isPublic ? `t.me/${slug}` : 'Private Invite Link',
    },
    members,
    memberCount: members.length,
    inviteLink: `https://vesper.glass/+${slug}_${params.id.slice(-4)}`,
    isPublic: params.isPublic,
    slowModeSeconds: 0,
    unreadCount: 0,
    isPinned: false,
    isMuted: false,
    lastMessagePreview: introText,
    lastMessageTime: params.timestamp,
    lastMessageSenderId: params.owner.id,
  };

  return {
    conversation,
    initialMessages: [introMsg],
  };
}

export function updateGroupMemberRole(
  conversations: Conversation[],
  convId: string,
  memberUserId: string,
  nextRole: MemberRole,
  customTitle?: string
): Conversation[] {
  return conversations.map((conv) => {
    if (conv.id !== convId || !conv.members) return conv;
    const nextMembers = conv.members.map((m) => {
      if (m.profile.id !== memberUserId || m.role === 'owner') return m;
      return {
        ...m,
        role: nextRole,
        title: customTitle !== undefined ? customTitle : nextRole === 'admin' ? 'Admin' : undefined,
        permissions:
          nextRole === 'admin'
            ? { ...DEFAULT_ADMIN_PERMISSIONS }
            : { ...DEFAULT_MEMBER_PERMISSIONS, canPostMessages: conv.kind !== 'channel' },
      };
    });
    return { ...conv, members: nextMembers };
  });
}

export function updateGroupMemberPermissions(
  conversations: Conversation[],
  convId: string,
  memberUserId: string,
  permissions: Partial<AdminPermissions>
): Conversation[] {
  return conversations.map((conv) => {
    if (conv.id !== convId || !conv.members) return conv;
    const nextMembers = conv.members.map((m) => {
      if (m.profile.id !== memberUserId) return m;
      return {
        ...m,
        permissions: { ...m.permissions, ...permissions },
      };
    });
    return { ...conv, members: nextMembers };
  });
}

export function addMemberToConversation(
  conversations: Conversation[],
  convId: string,
  profile: UserProfile
): Conversation[] {
  return conversations.map((conv) => {
    if (conv.id !== convId || !conv.members) return conv;
    if (conv.members.some((m) => m.profile.id === profile.id)) return conv;
    const nextMembers: GroupMember[] = [
      ...conv.members,
      {
        profile,
        role: 'member',
        permissions: {
          ...DEFAULT_MEMBER_PERMISSIONS,
          canPostMessages: conv.kind !== 'channel',
        },
      },
    ];
    const label =
      conv.kind === 'channel'
        ? `${nextMembers.length} subscribers`
        : `${nextMembers.length} members`;
    return {
      ...conv,
      members: nextMembers,
      memberCount: nextMembers.length,
      participant: {
        ...conv.participant,
        lastSeenLabel: label,
      },
    };
  });
}

export function removeMemberFromConversation(
  conversations: Conversation[],
  convId: string,
  memberUserId: string
): Conversation[] {
  return conversations.map((conv) => {
    if (conv.id !== convId || !conv.members) return conv;
    const target = conv.members.find((m) => m.profile.id === memberUserId);
    if (!target || target.role === 'owner') return conv;
    const nextMembers = conv.members.filter((m) => m.profile.id !== memberUserId);
    const label =
      conv.kind === 'channel'
        ? `${nextMembers.length} subscribers`
        : `${nextMembers.length} members`;
    return {
      ...conv,
      members: nextMembers,
      memberCount: nextMembers.length,
      participant: {
        ...conv.participant,
        lastSeenLabel: label,
      },
    };
  });
}

export function togglePinConversation(
  conversations: Conversation[],
  convId: string
): Conversation[] {
  return conversations.map((c) =>
    c.id === convId ? { ...c, isPinned: !c.isPinned } : c
  );
}

export function toggleMuteConversation(
  conversations: Conversation[],
  convId: string
): Conversation[] {
  return conversations.map((c) =>
    c.id === convId ? { ...c, isMuted: !c.isMuted } : c
  );
}

export function toggleArchiveConversation(
  conversations: Conversation[],
  convId: string
): Conversation[] {
  return conversations.map((c) =>
    c.id === convId
      ? { ...c, isArchived: !c.isArchived, isPinned: c.isArchived ? c.isPinned : false }
      : c
  );
}

export function markConversationRead(
  conversations: Conversation[],
  convId: string
): Conversation[] {
  return conversations.map((c) =>
    c.id === convId ? { ...c, unreadCount: 0 } : c
  );
}

export function toggleUnreadConversation(
  conversations: Conversation[],
  convId: string
): Conversation[] {
  return conversations.map((c) =>
    c.id === convId
      ? { ...c, unreadCount: c.unreadCount > 0 ? 0 : 1 }
      : c
  );
}

export function formatScheduleCountdown(
  deliverAt: number,
  nowTimestamp: number = Date.now()
): string {
  const diffSec = Math.max(1, Math.ceil((deliverAt - nowTimestamp) / 1000));
  if (diffSec < 60) {
    return `In ${diffSec}s`;
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    const remSec = diffSec % 60;
    return remSec > 0 && diffMin < 5 ? `In ${diffMin}m ${remSec}s` : `In ${diffMin}m`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    const remMin = diffMin % 60;
    return remMin > 0 ? `In ${diffHours}h ${remMin}m` : `In ${diffHours}h`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 365) {
    return `In ${diffDays}d`;
  }
  const years = Math.floor(diffDays / 365);
  const remDays = diffDays % 365;
  return remDays > 0 ? `In ${years}y ${remDays}d` : `In ${years}y`;
}

export function formatScheduledDateTime(
  deliverAt: number,
  nowTimestamp: number = Date.now()
): string {
  const target = new Date(deliverAt);
  const now = new Date(nowTimestamp);
  const timeStr = `${target.getHours().toString().padStart(2, '0')}:${target
    .getMinutes()
    .toString()
    .padStart(2, '0')}`;
  const includeSeconds = Math.abs(deliverAt - nowTimestamp) < 120_000;
  const fullTimeStr = includeSeconds
    ? `${timeStr}:${target.getSeconds().toString().padStart(2, '0')}`
    : timeStr;

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTomorrow = startOfToday + 86_400_000;
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();

  if (startOfTarget === startOfToday) {
    return `Today, ${fullTimeStr}`;
  }
  if (startOfTarget === startOfTomorrow) {
    return `Tomorrow, ${fullTimeStr}`;
  }
  const datePart = target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: target.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
  return `${datePart} · ${fullTimeStr}`;
}

export function addDurationToTimestamp(
  baseMs: number,
  delta: {
    seconds?: number;
    minutes?: number;
    hours?: number;
    days?: number;
    months?: number;
    years?: number;
  }
): number {
  const d = new Date(baseMs);
  if (delta.years) d.setFullYear(d.getFullYear() + delta.years);
  if (delta.months) d.setMonth(d.getMonth() + delta.months);
  if (delta.days) d.setDate(d.getDate() + delta.days);
  if (delta.hours) d.setHours(d.getHours() + delta.hours);
  if (delta.minutes) d.setMinutes(d.getMinutes() + delta.minutes);
  if (delta.seconds) d.setSeconds(d.getSeconds() + delta.seconds);
  return d.getTime();
}

export function sortScheduledMessages(list: ScheduledMessage[]): ScheduledMessage[] {
  return [...list].sort((a, b) => a.deliverAt - b.deliverAt);
}

export function updateScheduledMessageInState(
  list: ScheduledMessage[],
  id: string,
  patch: Partial<Pick<ScheduledMessage, 'text' | 'deliverAt' | 'isSilent'>>
): ScheduledMessage[] {
  return list.map((item) => {
    if (item.id !== id) return item;
    const nextText =
      patch.text !== undefined
        ? patch.text.trim() || (item.attachment ? '' : item.text)
        : item.text;
    return {
      ...item,
      text: nextText,
      deliverAt: patch.deliverAt !== undefined ? patch.deliverAt : item.deliverAt,
      isSilent: patch.isSilent !== undefined ? patch.isSilent : item.isSilent,
    };
  });
}

export function flushQueuedMessagesInState(
  messagesByConv: Record<string, Message[]>
): { changed: boolean; messagesByConv: Record<string, Message[]> } {
  let changed = false;
  const next: Record<string, Message[]> = {};
  for (const [convId, list] of Object.entries(messagesByConv)) {
    let listChanged = false;
    const updated = list.map((m) => {
      if (m.status === 'queued') {
        changed = true;
        listChanged = true;
        return { ...m, status: 'delivered' as const };
      }
      return m;
    });
    next[convId] = listChanged ? updated : list;
  }
  return { changed, messagesByConv: changed ? next : messagesByConv };
}

export function markViewOnceConsumedInState(
  messagesByConv: Record<string, Message[]>,
  convId: string,
  messageId: string
): Record<string, Message[]> {
  const list = messagesByConv[convId];
  if (!list) return messagesByConv;
  return {
    ...messagesByConv,
    [convId]: list.map((m) =>
      m.id === messageId && m.attachment
        ? {
            ...m,
            attachment: {
              ...m.attachment,
              viewOnceConsumed: true,
            },
          }
        : m
    ),
  };
}

export function addChannelCommentInState(
  messagesByConv: Record<string, Message[]>,
  convId: string,
  messageId: string,
  comment: ChannelComment
): Record<string, Message[]> {
  const list = messagesByConv[convId];
  if (!list) return messagesByConv;
  return {
    ...messagesByConv,
    [convId]: list.map((m) =>
      m.id === messageId
        ? { ...m, comments: [...(m.comments ?? []), comment] }
        : m
    ),
  };
}

export function appendAdminLog(
  conversations: Conversation[],
  convId: string,
  actorName: string,
  action: string,
  timestamp: number = Date.now()
): Conversation[] {
  const entry: AdminLogEntry = {
    id: `log-${timestamp}-${Math.random().toString(36).slice(2, 5)}`,
    actorName,
    action,
    timestamp,
  };
  return conversations.map((conv) =>
    conv.id === convId
      ? { ...conv, adminLogs: [entry, ...(conv.adminLogs ?? [])].slice(0, 40) }
      : conv
  );
}

export function approveJoinRequestInState(
  conversations: Conversation[],
  convId: string,
  requestId: string,
  actorName: string,
  timestamp: number = Date.now()
): Conversation[] {
  const targetConv = conversations.find((c) => c.id === convId);
  const req = targetConv?.joinRequests?.find((r) => r.id === requestId);
  if (!targetConv || !req) return conversations;

  const added = addMemberToConversation(conversations, convId, req.profile).map((c) =>
    c.id === convId
      ? {
          ...c,
          joinRequests: (c.joinRequests ?? []).filter((r) => r.id !== requestId),
        }
      : c
  );
  return appendAdminLog(
    added,
    convId,
    actorName,
    `Approved join request for ${req.profile.name}`,
    timestamp
  );
}

export function declineJoinRequestInState(
  conversations: Conversation[],
  convId: string,
  requestId: string,
  actorName: string,
  timestamp: number = Date.now()
): Conversation[] {
  const targetConv = conversations.find((c) => c.id === convId);
  const req = targetConv?.joinRequests?.find((r) => r.id === requestId);
  if (!targetConv || !req) return conversations;

  const next = conversations.map((c) =>
    c.id === convId
      ? {
          ...c,
          joinRequests: (c.joinRequests ?? []).filter((r) => r.id !== requestId),
        }
      : c
  );
  return appendAdminLog(
    next,
    convId,
    actorName,
    `Declined join request for ${req.profile.name}`,
    timestamp
  );
}

export interface ExtractedLinkItem {
  url: string;
  label?: string;
  messageId: string;
  timestamp: number;
  senderName: string;
}

export function extractLinksFromMessages(messages: Message[]): ExtractedLinkItem[] {
  const results: ExtractedLinkItem[] = [];
  const mdLinkRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  const rawUrlRe = /https?:\/\/[^\s<>()]+/g;

  for (const m of messages) {
    const seen = new Set<string>();
    let match: RegExpExecArray | null;
    mdLinkRe.lastIndex = 0;
    while ((match = mdLinkRe.exec(m.text)) !== null) {
      const url = match[2];
      if (!seen.has(url)) {
        seen.add(url);
        results.push({
          url,
          label: match[1],
          messageId: m.id,
          timestamp: m.timestamp,
          senderName: m.senderName ?? (m.senderId === 'me' ? 'You' : 'Member'),
        });
      }
    }
    rawUrlRe.lastIndex = 0;
    while ((match = rawUrlRe.exec(m.text)) !== null) {
      const url = match[0].replace(/[.,;!?]+$/, '');
      if (!seen.has(url)) {
        seen.add(url);
        results.push({
          url,
          messageId: m.id,
          timestamp: m.timestamp,
          senderName: m.senderName ?? (m.senderId === 'me' ? 'You' : 'Member'),
        });
      }
    }
  }
  return results.sort((a, b) => b.timestamp - a.timestamp);
}

export function markConversationsReadBatch(
  conversations: Conversation[],
  convIds: string[]
): Conversation[] {
  const set = new Set(convIds);
  return conversations.map((c) => (set.has(c.id) ? { ...c, unreadCount: 0 } : c));
}

export function archiveConversationsBatch(
  conversations: Conversation[],
  convIds: string[]
): Conversation[] {
  const set = new Set(convIds);
  return conversations.map((c) =>
    set.has(c.id) ? { ...c, isArchived: true, isPinned: false } : c
  );
}

export function muteConversationsBatch(
  conversations: Conversation[],
  convIds: string[],
  muted: boolean = true
): Conversation[] {
  const set = new Set(convIds);
  return conversations.map((c) => (set.has(c.id) ? { ...c, isMuted: muted } : c));
}

