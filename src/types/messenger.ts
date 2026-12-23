export type ThemeMode = 'dark' | 'light';

export type PresenceStatus = 'online' | 'away' | 'offline';

export type FilterTab =
  | 'all'
  | 'unread'
  | 'personal'
  | 'work'
  | 'channels'
  | 'pinned'
  | 'archived';

export type ChatFolder = 'personal' | 'work';

export type DensityMode = 'spacious' | 'compact';

export type ActivityStatus = 'typing' | 'recording' | 'uploading' | null;

export type BackdropMode = 'caustics' | 'obsidian' | 'silver-mist';

export type ConversationKind = 'direct' | 'group' | 'channel';

export type MemberRole = 'owner' | 'admin' | 'member';

export interface AdminPermissions {
  canChangeInfo: boolean;
  canDeleteMessages: boolean;
  canPinMessages: boolean;
  canManageCalls: boolean;
  canInviteUsers: boolean;
  canPostMessages: boolean;
}

export interface GroupMember {
  profile: UserProfile;
  role: MemberRole;
  title?: string;
  permissions: AdminPermissions;
}

export interface AdminLogEntry {
  id: string;
  actorName: string;
  action: string;
  timestamp: number;
}

export interface JoinRequest {
  id: string;
  profile: UserProfile;
  message?: string;
  requestedAt: number;
}

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  role: string;
  initials: string;
  presence: PresenceStatus;
  lastSeenLabel: string;
  bio: string;
  location: string;
}

export interface ReactionItem {
  symbol: string;
  userIds: string[];
}

export type AttachmentType =
  | 'image'
  | 'audio'
  | 'video-note'
  | 'gif'
  | 'location'
  | 'contact'
  | 'poll'
  | 'file';

export interface PollOption {
  id: string;
  text: string;
  voterIds: string[];
}

export interface PollData {
  question: string;
  options: PollOption[];
  isAnonymous?: boolean;
  isMultipleChoice?: boolean;
  correctOptionId?: string;
  explanation?: string;
}

export interface MessageAttachment {
  id: string;
  type: AttachmentType;
  title?: string;
  subtitle?: string;
  url?: string;
  durationSeconds?: number;
  waveform?: number[];
  coordinates?: string;
  fileSizeLabel?: string;
  fileExtension?: string;
  fileContentPreview?: string;
  isSpoiler?: boolean;
  isViewOnce?: boolean;
  viewOnceConsumed?: boolean;
  isMusicTrack?: boolean;
  artist?: string;
  quality?: 'compressed' | 'original';
  poll?: PollData;
}

export interface ReplyReference {
  messageId: string;
  senderName: string;
  previewText: string;
  quotedText?: string;
}

export interface ChannelComment {
  id: string;
  senderName: string;
  senderInitials: string;
  text: string;
  timestamp: number;
}

export type DeliveryStatus = 'queued' | 'sent' | 'delivered' | 'read';

export type MessageKind = 'standard' | 'call-event' | 'system-event';

export interface CallEventInfo {
  mode: 'audio' | 'video';
  direction?: 'outgoing' | 'incoming';
  durationSeconds: number;
  status: 'completed' | 'cancelled' | 'declined' | 'missed';
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  text: string;
  timestamp: number;
  status: DeliveryStatus;
  reactions: ReactionItem[];
  replyTo?: ReplyReference;
  attachment?: MessageAttachment;
  kind?: MessageKind;
  callEvent?: CallEventInfo;
  isEdited?: boolean;
  isPinned?: boolean;
  isSilent?: boolean;
  forwardedFrom?: string;
  expiresAt?: number;
  comments?: ChannelComment[];
  viewsCount?: number;
  sharesCount?: number;
}

export interface Conversation {
  id: string;
  kind?: ConversationKind;
  folder?: ChatFolder;
  participant: UserProfile;
  members?: GroupMember[];
  memberCount?: number;
  inviteLink?: string;
  isPublic?: boolean;
  slowModeSeconds?: number;
  autoDeleteSeconds?: number;
  unreadCount: number;
  isPinned: boolean;
  isMuted: boolean;
  isArchived?: boolean;
  isBlocked?: boolean;
  lastMessagePreview: string;
  lastMessageTime: number;
  lastMessageSenderId: string;
  draft?: string;
  adminLogs?: AdminLogEntry[];
  joinRequests?: JoinRequest[];
}

export interface SendMessagePayload {
  senderId: string;
  senderName?: string;
  text: string;
  timestamp: number;
  replyTo?: ReplyReference;
  attachment?: MessageAttachment;
  forwardedFrom?: string;
  isSilent?: boolean;
  expiresAt?: number;
  status?: DeliveryStatus;
}

export interface ScheduledMessage {
  id: string;
  conversationId: string;
  text: string;
  attachment?: MessageAttachment;
  replyTo?: ReplyReference;
  isSilent?: boolean;
  deliverAt: number;
}

export interface ScheduledCallEvent {
  id: string;
  conversationId: string;
  title: string;
  mode: 'audio' | 'video';
  startsAt: number;
  reminderSet?: boolean;
}

export interface UploadQueueItem {
  id: string;
  conversationId: string;
  fileName: string;
  fileSizeLabel: string;
  progress: number;
  isPaused: boolean;
  attachment: MessageAttachment;
}

export interface SearchHit {
  message: Message;
  conversation: Conversation;
}

export type GlobalSearchCategory =
  | 'all'
  | 'chats'
  | 'groups'
  | 'media'
  | 'voice'
  | 'places';

export type MessageRenderItem =
  | {
      kind: 'date-separator';
      id: string;
      label: string;
      timestamp: number;
    }
  | {
      kind: 'unread-separator';
      id: string;
      count: number;
    }
  | {
      kind: 'call-event';
      id: string;
      message: Message;
    }
  | {
      kind: 'message';
      id: string;
      message: Message;
      isFirstInGroup: boolean;
      isLastInGroup: boolean;
      showTimestampRow: boolean;
    };
