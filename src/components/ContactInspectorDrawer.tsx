import { useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  FileText,
  Film,
  History,
  Link2,
  MapPin,
  Megaphone,
  Mic,
  Music,
  Phone,
  Pin,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  AdminPermissions,
  Conversation,
  MemberRole,
  Message,
  MessageAttachment,
  UserProfile,
} from '../types/messenger';
import {
  extractLinksFromMessages,
  formatDuration,
  formatMessageTime,
} from '../utils/messengerLogic';
import { Avatar } from './Avatar';

interface ContactInspectorDrawerProps {
  conversation: Conversation;
  messages: Message[];
  directoryContacts: UserProfile[];
  onClose: () => void;
  onTogglePin: () => void;
  onToggleMute: () => void;
  onToggleBlock: () => void;
  onOpenSearch: () => void;
  onStartCall: (mode: 'audio' | 'video') => void;
  onOpenLightbox: (url: string, title?: string) => void;
  onOpenDocument?: (attachment: MessageAttachment) => void;
  onJumpToMessage: (messageId: string) => void;
  onClearHistory: () => void;
  onUpdateMemberRole?: (userId: string, role: MemberRole) => void;
  onUpdateMemberPermissions?: (
    userId: string,
    perms: Partial<AdminPermissions>
  ) => void;
  onAddMember?: (profile: UserProfile) => void;
  onRemoveMember?: (userId: string) => void;
  onUpdateEntityInfo?: (patch: {
    name?: string;
    bio?: string;
    slowModeSeconds?: number;
  }) => void;
  onApproveJoinRequest?: (requestId: string) => void;
  onDeclineJoinRequest?: (requestId: string) => void;
  onSimulateJoinRequest?: () => void;
}

type InspectorTab =
  | 'members'
  | 'media'
  | 'files'
  | 'links'
  | 'voice'
  | 'gifs'
  | 'locations'
  | 'pinned'
  | 'logs';

export function ContactInspectorDrawer({
  conversation,
  messages,
  directoryContacts,
  onClose,
  onTogglePin,
  onToggleMute,
  onToggleBlock,
  onOpenSearch,
  onStartCall,
  onOpenLightbox,
  onOpenDocument,
  onJumpToMessage,
  onClearHistory,
  onUpdateMemberRole,
  onUpdateMemberPermissions,
  onAddMember,
  onRemoveMember,
  onUpdateEntityInfo,
  onApproveJoinRequest,
  onDeclineJoinRequest,
  onSimulateJoinRequest,
}: ContactInspectorDrawerProps) {
  const { participant } = conversation;
  const isGroup = conversation.kind === 'group';
  const isChannel = conversation.kind === 'channel';
  const isEntity = isGroup || isChannel;

  const [activeTab, setActiveTab] = useState<InspectorTab>(
    isEntity ? 'members' : 'media'
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [expandedAdminId, setExpandedAdminId] = useState<string | null>(null);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [isEditingEntity, setIsEditingEntity] = useState(false);
  const [draftName, setDraftName] = useState(participant.name);
  const [draftBio, setDraftBio] = useState(participant.bio);

  const sharedImages = messages.filter(
    (m) =>
      (m.attachment?.type === 'image' || m.attachment?.type === 'video-note') &&
      !m.attachment.isViewOnce
  );
  const sharedFiles = messages.filter((m) => m.attachment?.type === 'file');
  const sharedVoice = messages.filter((m) => m.attachment?.type === 'audio');
  const sharedGifs = messages.filter((m) => m.attachment?.type === 'gif');
  const sharedLinks = extractLinksFromMessages(messages);
  const sharedLocations = messages.filter((m) => m.attachment?.type === 'location');
  const pinnedMsgs = messages.filter((m) => m.isPinned);
  const joinRequests = conversation.joinRequests ?? [];
  const adminLogs = conversation.adminLogs ?? [];

  const tabs: { id: InspectorTab; label: string }[] = isEntity
    ? [
        { id: 'members', label: isChannel ? 'Admins' : 'Members' },
        { id: 'media', label: 'Media' },
        { id: 'files', label: 'Files' },
        { id: 'links', label: 'Links' },
        { id: 'voice', label: 'Voice' },
        { id: 'gifs', label: 'GIFs' },
        { id: 'pinned', label: 'Pinned' },
        { id: 'logs', label: `Log (${adminLogs.length})` },
      ]
    : [
        { id: 'media', label: 'Media' },
        { id: 'files', label: 'Files' },
        { id: 'links', label: 'Links' },
        { id: 'voice', label: 'Voice' },
        { id: 'gifs', label: 'GIFs' },
        { id: 'locations', label: 'Places' },
        { id: 'pinned', label: 'Pinned' },
      ];

  const members = conversation.members ?? [];
  const addableContacts = directoryContacts.filter(
    (c) => !members.some((m) => m.profile.id === c.id)
  );

  const handleCopyInvite = async () => {
    if (!conversation.inviteLink) return;
    try {
      await navigator.clipboard.writeText(conversation.inviteLink);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1600);
    } catch {
      setCopiedLink(false);
    }
  };

  const permissionLabels: { key: keyof AdminPermissions; label: string }[] = [
    { key: 'canChangeInfo', label: 'Change Info' },
    { key: 'canDeleteMessages', label: 'Delete Messages' },
    { key: 'canPinMessages', label: 'Pin Messages' },
    { key: 'canInviteUsers', label: 'Invite Users' },
    { key: 'canManageCalls', label: 'Manage Voice/Calls' },
    { key: 'canPostMessages', label: 'Post Messages' },
  ];

  return (
    <motion.aside
      initial={{ opacity: 0, x: 28 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 28 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      aria-label={isGroup ? 'Group details' : isChannel ? 'Channel details' : 'Contact details'}
      className="lg-surface-shell fixed inset-y-0 right-0 z-40 flex h-full w-full flex-col overflow-hidden sm:w-[370px] md:inset-y-3 md:right-3 md:h-auto md:rounded-[28px] xl:static xl:inset-auto xl:z-auto xl:h-full xl:w-[348px] xl:shrink-0"
    >
      {/* Top Close Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          {isGroup && <Users className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />}
          {isChannel && <Megaphone className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />}
          <span className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {isGroup ? 'Group Info' : isChannel ? 'Channel Info' : 'Profile & Shared'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {isEntity && onUpdateEntityInfo && (
            <button
              type="button"
              onClick={() => {
                setDraftName(participant.name);
                setDraftBio(participant.bio);
                setIsEditingEntity((v) => !v);
              }}
              aria-label="Edit group or channel settings"
              className="lg-crystal-control flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
            >
              <Settings2 className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="lg-crystal-control flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="lg-scroll flex-1 overflow-y-auto px-5 pb-6 pt-2">
        {/* Identity Hero */}
        <div className="flex flex-col items-center text-center">
          <Avatar
            name={participant.name}
            initials={participant.initials}
            size="xl"
            presence={participant.presence}
            showPresence={!isEntity}
          />
          {isEditingEntity && onUpdateEntityInfo ? (
            <div className="mt-3 w-full space-y-2 rounded-2xl border border-white/70 bg-white/55 p-3 text-left dark:border-white/12 dark:bg-white/[0.04]">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                aria-label="Entity name"
                className="h-10 sm:h-9 w-full rounded-xl border border-black/10 bg-white/80 px-3 text-[16px] sm:text-xs font-semibold text-zinc-900 focus:outline-none dark:border-white/12 dark:bg-black/40 dark:text-white"
              />
              <textarea
                rows={2}
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
                aria-label="Entity bio"
                className="w-full resize-none rounded-xl border border-black/10 bg-white/80 px-3 py-2 text-[16px] sm:text-xs text-zinc-800 focus:outline-none dark:border-white/12 dark:bg-black/40 dark:text-zinc-200"
              />
              {isGroup && (
                <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-400">
                  <span>Slow Mode</span>
                  <div className="flex gap-1">
                    {[0, 10, 30].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onUpdateEntityInfo({ slowModeSeconds: sec })}
                        className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                          (conversation.slowModeSeconds ?? 0) === sec
                            ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                            : 'bg-black/5 text-zinc-600 dark:bg-white/10 dark:text-zinc-300'
                        }`}
                      >
                        {sec === 0 ? 'Off' : `${sec}s`}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsEditingEntity(false)}
                  className="rounded-full px-3 py-1 text-[11px] text-zinc-500"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateEntityInfo({
                      name: draftName.trim() || participant.name,
                      bio: draftBio.trim(),
                    });
                    setIsEditingEntity(false);
                  }}
                  className="rounded-full bg-zinc-900 px-3.5 py-1 text-[11px] font-semibold text-white dark:bg-white dark:text-black"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <>
              <h3 className="mt-3.5 font-display text-lg font-semibold tracking-[-0.02em] text-zinc-900 dark:text-white">
                {participant.name}
              </h3>
              <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                {participant.role} · {participant.handle}
              </p>
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                <MapPin className="h-3 w-3" />
                <span>{participant.location}</span>
              </div>
            </>
          )}
        </div>

        {/* Invite Link Card for Groups & Channels */}
        {isEntity && conversation.inviteLink && (
          <button
            type="button"
            onClick={handleCopyInvite}
            className="lg-crystal-control mt-4 flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <Link2 className="h-4 w-4 shrink-0 text-zinc-700 dark:text-zinc-300" />
              <div className="min-w-0">
                <div className="text-[10.5px] font-medium text-zinc-500 dark:text-zinc-400">
                  Invite Link
                </div>
                <div className="truncate font-mono-tabular text-xs font-medium text-zinc-900 dark:text-zinc-100">
                  {conversation.inviteLink}
                </div>
              </div>
            </div>
            {copiedLink ? (
              <Check className="h-4 w-4 shrink-0 text-zinc-900 dark:text-white" />
            ) : (
              <Copy className="h-3.5 w-3.5 shrink-0 text-zinc-500 dark:text-zinc-400" />
            )}
          </button>
        )}

        {/* Quick Control Row */}
        <div className={`mt-4 grid gap-2 ${isChannel ? 'grid-cols-2' : 'grid-cols-4'}`}>
          {!isChannel && (
            <>
              <button
                type="button"
                onClick={() => onStartCall('audio')}
                className="lg-crystal-control flex flex-col items-center justify-center gap-1.5 rounded-2xl py-2.5 text-[11px] font-medium text-zinc-800 transition-transform active:scale-95 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
              >
                <Phone className="h-4 w-4 stroke-[1.7]" />
                <span>Call</span>
              </button>

              <button
                type="button"
                onClick={() => onStartCall('video')}
                className="lg-crystal-control flex flex-col items-center justify-center gap-1.5 rounded-2xl py-2.5 text-[11px] font-medium text-zinc-800 transition-transform active:scale-95 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
              >
                <Video className="h-4 w-4 stroke-[1.7]" />
                <span>Video</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl py-2.5 text-[11px] font-medium transition-transform active:scale-95 ${
              conversation.isMuted
                ? 'lg-crystal-control-active'
                : 'lg-crystal-control text-zinc-800 dark:text-zinc-200'
            }`}
          >
            {conversation.isMuted ? (
              <BellOff className="h-4 w-4 stroke-[1.7]" />
            ) : (
              <Bell className="h-4 w-4 stroke-[1.7]" />
            )}
            <span>{conversation.isMuted ? 'Muted' : 'Mute'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSearch();
              onClose();
            }}
            className="lg-crystal-control flex flex-col items-center justify-center gap-1.5 rounded-2xl py-2.5 text-[11px] font-medium text-zinc-800 transition-transform active:scale-95 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
          >
            <Search className="h-4 w-4 stroke-[1.7]" />
            <span>Search</span>
          </button>
        </div>

        <div aria-hidden="true" className="my-5 h-px bg-black/[0.08] dark:bg-white/[0.07]" />

        {/* Bio */}
        <div>
          <h4 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">About</h4>
          <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-800 dark:text-zinc-200">
            {participant.bio}
          </p>
        </div>

        <div aria-hidden="true" className="my-5 h-px bg-black/[0.08] dark:bg-white/[0.07]" />

        {/* Tabbed Governance & Shared Media Vault */}
        <div>
          <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-2xl border border-white/65 bg-black/[0.05] p-1 dark:border-white/10 dark:bg-black/35">
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-8 shrink-0 rounded-xl px-2.5 text-[11px] font-medium whitespace-nowrap transition-all ${
                    selected
                      ? 'bg-white/90 text-zinc-950 shadow-sm dark:bg-white/[0.15] dark:text-white'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-3">
            {/* Group / Channel Join Requests + Members & Admin Permissions */}
            {activeTab === 'members' && isEntity && (
              <div className="space-y-2.5">
                {/* Pending Join Requests Queue */}
                {(joinRequests.length > 0 || onSimulateJoinRequest) && (
                  <div className="rounded-2xl border border-white/70 bg-white/45 p-2.5 dark:border-white/12 dark:bg-white/[0.04]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-700 dark:text-zinc-300">
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>Join Requests ({joinRequests.length})</span>
                      </span>
                      {onSimulateJoinRequest && (
                        <button
                          type="button"
                          onClick={onSimulateJoinRequest}
                          className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-700 hover:bg-black/10 dark:bg-white/10 dark:text-zinc-200"
                        >
                          + Simulate
                        </button>
                      )}
                    </div>
                    {joinRequests.length === 0 ? (
                      <p className="mt-1.5 text-[11px] text-zinc-500">
                        No pending join requests.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {joinRequests.map((req) => (
                          <div
                            key={req.id}
                            className="rounded-xl border border-black/8 bg-white/60 p-2 dark:border-white/10 dark:bg-black/35"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                                  {req.profile.name}
                                </div>
                                <div className="truncate text-[10.5px] text-zinc-500 dark:text-zinc-400">
                                  {req.message ?? req.profile.role}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onApproveJoinRequest?.(req.id)}
                                  className="rounded-full bg-zinc-900 px-2.5 py-1 text-[10.5px] font-semibold text-white dark:bg-white dark:text-black"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeclineJoinRequest?.(req.id)}
                                  className="lg-crystal-control rounded-full px-2 py-1 text-[10.5px] font-medium text-zinc-700 dark:text-zinc-300"
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {onAddMember && addableContacts.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowAddPicker((s) => !s)}
                      className="lg-crystal-control flex w-full items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-semibold text-zinc-900 dark:text-white"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>
                        {showAddPicker
                          ? 'Close picker'
                          : isChannel
                            ? 'Add Administrator / Subscriber'
                            : 'Add Member'}
                      </span>
                    </button>

                    {showAddPicker && (
                      <div className="mt-2 space-y-1 rounded-2xl border border-white/65 bg-white/50 p-1.5 dark:border-white/12 dark:bg-black/35">
                        {addableContacts.map((person) => (
                          <button
                            key={person.id}
                            type="button"
                            onClick={() => {
                              onAddMember(person);
                              setShowAddPicker(false);
                            }}
                            className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs hover:bg-black/[0.05] dark:hover:bg-white/10"
                          >
                            <span className="font-medium text-zinc-900 dark:text-white">
                              {person.name}
                            </span>
                            <span className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                              Add
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {members.map((member) => {
                  const isOwner = member.role === 'owner';
                  const isAdmin = member.role === 'admin';
                  const isExpanded = expandedAdminId === member.profile.id;

                  return (
                    <div
                      key={member.profile.id}
                      className="rounded-2xl border border-white/70 bg-white/45 p-2.5 dark:border-white/10 dark:bg-white/[0.04]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar
                            name={member.profile.name}
                            initials={member.profile.initials}
                            size="sm"
                            presence={member.profile.presence}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                              {member.profile.name}
                            </div>
                            <div className="truncate text-[10.5px] text-zinc-500 dark:text-zinc-400">
                              {member.title || member.profile.role}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {isOwner ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold text-white dark:bg-white dark:text-black">
                              <Crown className="h-2.5 w-2.5" />
                              Owner
                            </span>
                          ) : (
                            <>
                              {onUpdateMemberRole && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateMemberRole(
                                      member.profile.id,
                                      isAdmin ? 'member' : 'admin'
                                    )
                                  }
                                  title={isAdmin ? 'Demote to Member' : 'Promote to Admin'}
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                                    isAdmin
                                      ? 'bg-zinc-800 text-white dark:bg-white/20 dark:text-white'
                                      : 'border border-black/15 text-zinc-600 hover:text-zinc-950 dark:border-white/15 dark:text-zinc-400 dark:hover:text-white'
                                  }`}
                                >
                                  {isAdmin ? 'Admin' : '+Admin'}
                                </button>
                              )}
                              {isAdmin && onUpdateMemberPermissions && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedAdminId(
                                      isExpanded ? null : member.profile.id
                                    )
                                  }
                                  aria-label={`Permissions for ${member.profile.name}`}
                                  className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-600 hover:bg-black/10 dark:text-zinc-300 dark:hover:bg-white/10"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {onRemoveMember && (
                                <button
                                  type="button"
                                  onClick={() => onRemoveMember(member.profile.id)}
                                  aria-label={`Remove ${member.profile.name}`}
                                  className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-500 hover:bg-black/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                                >
                                  <UserMinus className="h-3 w-3" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {/* Granular Admin Permissions Matrix */}
                      {isExpanded && isAdmin && onUpdateMemberPermissions && (
                        <div className="mt-2.5 space-y-1.5 border-t border-black/[0.06] pt-2 dark:border-white/10">
                          <div className="text-[10.5px] font-semibold uppercase tracking-[0.04em] text-zinc-500 dark:text-zinc-400">
                            Admin Rights
                          </div>
                          {permissionLabels.map(({ key, label }) => {
                            const enabled = member.permissions[key];
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() =>
                                  onUpdateMemberPermissions(member.profile.id, {
                                    [key]: !enabled,
                                  })
                                }
                                className="flex w-full items-center justify-between rounded-xl px-2 py-1 text-[11px] text-zinc-800 hover:bg-black/[0.04] dark:text-zinc-200 dark:hover:bg-white/[0.06]"
                              >
                                <span>{label}</span>
                                <span
                                  className={`flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                                    enabled
                                      ? 'justify-end bg-zinc-900 dark:bg-white'
                                      : 'justify-start bg-zinc-300 dark:bg-zinc-700'
                                  }`}
                                >
                                  <span
                                    className={`h-3 w-3 rounded-full ${
                                      enabled
                                        ? 'bg-white dark:bg-black'
                                        : 'bg-white dark:bg-zinc-300'
                                    }`}
                                  />
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'media' &&
              (sharedImages.length === 0 ? (
                <p className="py-4 text-center text-xs text-zinc-500">
                  No photos or video notes shared yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {sharedImages.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() =>
                        msg.attachment?.url
                          ? onOpenLightbox(msg.attachment.url, msg.attachment?.title)
                          : onJumpToMessage(msg.id)
                      }
                      aria-label={`Inspect ${msg.attachment?.title ?? 'shared photograph'}`}
                      className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-black/12 bg-zinc-900 dark:border-white/14"
                    >
                      {msg.attachment?.url ? (
                        <img
                          src={msg.attachment.url}
                          alt={msg.attachment?.title ?? 'Shared media'}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover grayscale transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[11px] text-zinc-300">
                          <Video className="h-5 w-5" />
                          <span>Video Note</span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              ))}

            {activeTab === 'files' &&
              (sharedFiles.length === 0 ? (
                <p className="py-4 text-center text-xs text-zinc-500">
                  No documents or code files shared yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {sharedFiles.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => {
                        if (onOpenDocument && msg.attachment) {
                          onOpenDocument(msg.attachment);
                        } else {
                          onJumpToMessage(msg.id);
                          onClose();
                        }
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-2xl border border-white/65 bg-white/45 px-3 py-2.5 text-left hover:bg-white/75 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-zinc-700 dark:text-zinc-300" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                            {msg.attachment?.title ?? 'Document'}
                          </div>
                          <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                            {msg.attachment?.fileSizeLabel ?? 'Tap to view in-app'}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[10.5px] text-zinc-500 dark:text-zinc-400">
                        {msg.attachment?.fileExtension ?? 'FILE'}
                      </span>
                    </button>
                  ))}
                </div>
              ))}

            {activeTab === 'links' &&
              (sharedLinks.length === 0 ? (
                <p className="py-4 text-center text-xs text-zinc-500">
                  No links shared in this conversation yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {sharedLinks.map((lnk, idx) => (
                    <div
                      key={`${lnk.messageId}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-2xl border border-white/65 bg-white/45 px-3 py-2.5 dark:border-white/10 dark:bg-white/[0.04]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToMessage(lnk.messageId);
                          onClose();
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                          {lnk.label ?? lnk.url}
                        </div>
                        <div className="truncate text-[10.5px] text-zinc-500 dark:text-zinc-400">
                          {lnk.url}
                        </div>
                      </button>
                      <a
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${lnk.url}`}
                        className="lg-crystal-control flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  ))}
                </div>
              ))}

            {activeTab === 'voice' &&
              (sharedVoice.length === 0 ? (
                <p className="py-4 text-center text-xs text-zinc-500">
                  No voice notes or music tracks in this thread.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {sharedVoice.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => {
                        onJumpToMessage(msg.id);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-2xl border border-white/65 bg-white/45 px-3 py-2.5 text-left hover:bg-white/75 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {msg.attachment?.isMusicTrack ? (
                          <Music className="h-3.5 w-3.5 shrink-0 text-zinc-700 dark:text-zinc-300" />
                        ) : (
                          <Mic className="h-3.5 w-3.5 shrink-0 text-zinc-700 dark:text-zinc-300" />
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                            {msg.attachment?.title ?? 'Voice Note'}
                          </div>
                          {msg.attachment?.artist && (
                            <div className="truncate text-[10.5px] text-zinc-500">
                              {msg.attachment.artist}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[11px] text-zinc-500 dark:text-zinc-400">
                        {formatDuration(msg.attachment?.durationSeconds ?? 0)}
                      </span>
                    </button>
                  ))}
                </div>
              ))}

            {activeTab === 'gifs' &&
              (sharedGifs.length === 0 ? (
                <p className="py-4 text-center text-xs text-zinc-500">
                  No GIFs shared in this chat yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {sharedGifs.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => {
                        onJumpToMessage(msg.id);
                        onClose();
                      }}
                      className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/65 bg-zinc-900 p-4 text-white"
                    >
                      <Film className="h-5 w-5" />
                      <span className="truncate text-[11px] font-medium">
                        {msg.attachment?.title ?? 'GIF Loop'}
                      </span>
                    </button>
                  ))}
                </div>
              ))}

            {activeTab === 'locations' &&
              (sharedLocations.length === 0 ? (
                <p className="py-4 text-center text-xs text-zinc-500">
                  No locations shared yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {sharedLocations.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => {
                        onJumpToMessage(msg.id);
                        onClose();
                      }}
                      className="flex w-full items-start gap-2.5 rounded-2xl border border-white/65 bg-white/45 px-3 py-2.5 text-left hover:bg-white/75 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                    >
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-700 dark:text-zinc-300" />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                          {msg.attachment?.title}
                        </div>
                        <div className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                          {msg.attachment?.coordinates ?? msg.attachment?.subtitle}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              ))}

            {activeTab === 'pinned' &&
              (pinnedMsgs.length === 0 ? (
                <p className="py-4 text-center text-xs text-zinc-500">
                  No pinned messages in this chat.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {pinnedMsgs.map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => {
                        onJumpToMessage(msg.id);
                        onClose();
                      }}
                      className="flex w-full items-start justify-between gap-2 rounded-2xl border border-white/65 bg-white/45 px-3 py-2.5 text-left hover:bg-white/75 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <Pin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-700 dark:text-zinc-300" />
                        <span className="line-clamp-2 text-xs text-zinc-800 dark:text-zinc-200">
                          {msg.text || msg.attachment?.title}
                        </span>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-[10.5px] text-zinc-500 dark:text-zinc-400">
                        {formatMessageTime(msg.timestamp)}
                      </span>
                    </button>
                  ))}
                </div>
              ))}

            {activeTab === 'logs' && isEntity && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-500 dark:text-zinc-400">
                  <History className="h-3.5 w-3.5" />
                  <span>Recent Admin Actions (48h)</span>
                </div>
                {adminLogs.length === 0 ? (
                  <p className="py-4 text-center text-xs text-zinc-500">
                    No admin actions recorded yet.
                  </p>
                ) : (
                  adminLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-2xl border border-white/65 bg-white/45 px-3 py-2 dark:border-white/10 dark:bg-white/[0.04]"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-zinc-900 dark:text-white">
                          {log.actorName}
                        </span>
                        <span className="font-mono-tabular inline-flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                          <Clock className="h-2.5 w-2.5" />
                          {formatMessageTime(log.timestamp)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-700 dark:text-zinc-300">
                        {log.action}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <div aria-hidden="true" className="my-5 h-px bg-black/[0.08] dark:bg-white/[0.07]" />

        {/* Conversation Actions */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={onTogglePin}
            className="lg-crystal-control flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium text-zinc-800 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <Pin className="h-3.5 w-3.5 stroke-[1.7]" />
            <span>{conversation.isPinned ? 'Unpin conversation' : 'Pin conversation'}</span>
          </button>

          {!isEntity && (
            <button
              type="button"
              onClick={onToggleBlock}
              className="lg-crystal-control flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-medium text-zinc-800 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
            >
              {conversation.isBlocked ? (
                <ShieldOff className="h-3.5 w-3.5 stroke-[1.7]" />
              ) : (
                <Shield className="h-3.5 w-3.5 stroke-[1.7]" />
              )}
              <span>{conversation.isBlocked ? 'Unblock contact' : 'Block contact'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClearHistory}
            className="lg-crystal-control flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-semibold text-zinc-950 transition-colors dark:text-white"
          >
            <Trash2 className="h-3.5 w-3.5 stroke-[1.7]" />
            <span>Clear message history...</span>
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
