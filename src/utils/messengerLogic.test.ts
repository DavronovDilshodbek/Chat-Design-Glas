import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCallEventMessage,
  addChannelCommentInState,
  addDurationToTimestamp,
  addMemberToConversation,
  approveJoinRequestInState,
  archiveConversationsBatch,
  createGroupOrChannelConversation,
  declineJoinRequestInState,
  deleteMessageFromState,
  deleteMessagesBatch,
  editMessageInState,
  extractLinksFromMessages,
  filterAndSortConversations,
  findNearestMatchIndex,
  flushQueuedMessagesInState,
  formatCallEventLabel,
  formatDuration,
  formatScheduleCountdown,
  formatScheduledDateTime,
  forwardMessagesToConversation,
  groupMessagesWithDateSeparators,
  markConversationRead,
  markConversationsReadBatch,
  markViewOnceConsumedInState,
  muteConversationsBatch,
  pruneExpiredMessages,
  removeMemberFromConversation,
  searchMessagesAcrossConversations,
  sendMessageToState,
  sortScheduledMessages,
  toggleArchiveConversation,
  toggleMuteConversation,
  togglePinConversation,
  togglePinMessageInState,
  toggleReactionOnMessage,
  updateGroupMemberPermissions,
  updateGroupMemberRole,
  updateScheduledMessageInState,
  voteOnPollMessage,
} from './messengerLogic';
import type { Conversation, Message, ScheduledMessage } from '../types/messenger';

const baseConversations: Conversation[] = [
  {
    id: 'c1',
    participant: {
      id: 'u1',
      name: 'Claire Vance',
      handle: '@claire.vance',
      role: 'Industrial Designer',
      initials: 'CV',
      presence: 'online',
      lastSeenLabel: 'Active now',
      bio: '',
      location: 'Zurich',
    },
    unreadCount: 2,
    isPinned: false,
    isMuted: false,
    lastMessagePreview: 'Checking the glass prism tolerances.',
    lastMessageTime: 2000,
    lastMessageSenderId: 'u1',
  },
  {
    id: 'c2',
    participant: {
      id: 'u2',
      name: 'Julian Mercer',
      handle: '@jmercer',
      role: 'Acoustic Architect',
      initials: 'JM',
      presence: 'away',
      lastSeenLabel: 'Last seen 18m ago',
      bio: '',
      location: 'London',
    },
    unreadCount: 0,
    isPinned: true,
    isMuted: false,
    lastMessagePreview: 'Sent the studio impulse recording.',
    lastMessageTime: 1000,
    lastMessageSenderId: 'u2',
  },
];

test('filterAndSortConversations handles pinned, unread, archived, and query filtering', () => {
  const allSorted = filterAndSortConversations(baseConversations, '', 'all');
  assert.equal(allSorted[0].id, 'c2');
  assert.equal(allSorted[1].id, 'c1');

  const unreadOnly = filterAndSortConversations(baseConversations, '', 'unread');
  assert.equal(unreadOnly.length, 1);
  assert.equal(unreadOnly[0].id, 'c1');

  const archivedList = toggleArchiveConversation(baseConversations, 'c1');
  const activeAfterArchive = filterAndSortConversations(archivedList, '', 'all');
  assert.equal(activeAfterArchive.length, 1);
  assert.equal(activeAfterArchive[0].id, 'c2');

  const archivedOnly = filterAndSortConversations(archivedList, '', 'archived');
  assert.equal(archivedOnly.length, 1);
  assert.equal(archivedOnly[0].id, 'c1');
});

test('groupMessagesWithDateSeparators inserts date separators and centered call events', () => {
  const day1 = new Date(2026, 10, 19, 10, 0, 0).getTime();
  const day2_a = new Date(2026, 10, 20, 14, 0, 0).getTime();
  const day2_b = new Date(2026, 10, 20, 14, 2, 0).getTime();
  const day2_call = new Date(2026, 10, 20, 14, 5, 0).getTime();

  const msgs: Message[] = [
    {
      id: 'm1',
      conversationId: 'c1',
      senderId: 'u1',
      text: 'Yesterday note',
      timestamp: day1,
      status: 'read',
      reactions: [],
    },
    {
      id: 'm2',
      conversationId: 'c1',
      senderId: 'me',
      text: 'First today',
      timestamp: day2_a,
      status: 'read',
      reactions: [],
    },
    {
      id: 'm3',
      conversationId: 'c1',
      senderId: 'me',
      text: 'Second quick follow-up',
      timestamp: day2_b,
      status: 'read',
      reactions: [],
    },
    {
      id: 'm-call',
      conversationId: 'c1',
      senderId: 'me',
      text: 'Audio Call · 0:42',
      timestamp: day2_call,
      status: 'read',
      reactions: [],
      kind: 'call-event',
      callEvent: { mode: 'audio', durationSeconds: 42, status: 'completed' },
    },
  ];

  const grouped = groupMessagesWithDateSeparators(msgs, day2_call + 1000);
  const separators = grouped.filter((g) => g.kind === 'date-separator');
  assert.equal(separators.length, 2);
  const callEvents = grouped.filter((g) => g.kind === 'call-event');
  assert.equal(callEvents.length, 1);
});

test('sendMessageToState, editMessageInState, and addCallEventMessage update state and previews', () => {
  const initialMessages: Record<string, Message[]> = { c1: [] };
  const sent = sendMessageToState(
    baseConversations,
    initialMessages,
    'c1',
    {
      senderId: 'me',
      text: 'Refractive index verified at 1.52.',
      timestamp: 5000,
    },
    'm-new'
  );

  const edited = editMessageInState(
    sent.conversations,
    sent.messagesByConv,
    'c1',
    'm-new',
    'Refractive index verified at 1.54.'
  );
  assert.equal(edited.messagesByConv.c1[0].isEdited, true);
  assert.equal(edited.conversations[0].lastMessagePreview, 'Refractive index verified at 1.54.');

  const withCall = addCallEventMessage(
    edited.conversations,
    edited.messagesByConv,
    'c1',
    { mode: 'video', durationSeconds: 65, status: 'completed' },
    'me',
    6000,
    'm-call-1'
  );
  assert.equal(withCall.messagesByConv.c1.length, 2);
  assert.equal(withCall.messagesByConv.c1[1].kind, 'call-event');
  assert.equal(withCall.conversations[0].lastMessagePreview, 'Video Call · 1:05');
});

test('togglePinMessageInState, forwardMessagesToConversation, and deleteMessagesBatch work cleanly', () => {
  const msgs: Record<string, Message[]> = {
    c1: [
      {
        id: 'm1',
        conversationId: 'c1',
        senderId: 'u1',
        text: 'Alpha lens spec',
        timestamp: 1500,
        status: 'read',
        reactions: [],
      },
      {
        id: 'm2',
        conversationId: 'c1',
        senderId: 'me',
        text: 'Beta chamfer spec',
        timestamp: 2000,
        status: 'delivered',
        reactions: [],
      },
    ],
    c2: [],
  };

  const pinned = togglePinMessageInState(msgs, 'c1', 'm1');
  assert.equal(pinned.c1[0].isPinned, true);

  const forwarded = forwardMessagesToConversation(
    baseConversations,
    pinned,
    'c2',
    [pinned.c1[0]],
    'me',
    9000,
    () => 'Claire Vance'
  );
  assert.equal(forwarded.messagesByConv.c2.length, 1);
  assert.equal(forwarded.messagesByConv.c2[0].forwardedFrom, 'Claire Vance');

  const batchDeleted = deleteMessagesBatch(
    forwarded.conversations,
    forwarded.messagesByConv,
    'c1',
    ['m1', 'm2']
  );
  assert.equal(batchDeleted.messagesByConv.c1.length, 0);
  assert.equal(batchDeleted.conversations[0].lastMessagePreview, 'No messages yet');
});

test('searchMessagesAcrossConversations searches scoped and global threads', () => {
  const msgs: Record<string, Message[]> = {
    c1: [
      {
        id: 'm1',
        conversationId: 'c1',
        senderId: 'u1',
        text: 'Sapphire glass prism tolerances',
        timestamp: 3000,
        status: 'read',
        reactions: [],
      },
    ],
    c2: [
      {
        id: 'm2',
        conversationId: 'c2',
        senderId: 'u2',
        text: 'Acoustic prism decay test',
        timestamp: 4000,
        status: 'read',
        reactions: [],
      },
    ],
  };

  const globalHits = searchMessagesAcrossConversations(baseConversations, msgs, 'prism');
  assert.equal(globalHits.length, 2);
  assert.equal(globalHits[0].message.id, 'm2');

  const scopedHits = searchMessagesAcrossConversations(baseConversations, msgs, 'prism', 'c1');
  assert.equal(scopedHits.length, 1);
  assert.equal(scopedHits[0].message.id, 'm1');
});

test('toggleReactionOnMessage, deleteMessageFromState, and conversation flags work accurately', () => {
  const messagesByConv: Record<string, Message[]> = {
    c1: [
      {
        id: 'm1',
        conversationId: 'c1',
        senderId: 'u1',
        text: 'Optical prototype ready',
        timestamp: 1000,
        status: 'read',
        reactions: [],
      },
      {
        id: 'm2',
        conversationId: 'c1',
        senderId: 'me',
        text: 'Delete me',
        timestamp: 2000,
        status: 'read',
        reactions: [],
      },
    ],
  };

  const added = toggleReactionOnMessage(messagesByConv, 'c1', 'm1', '♡', 'me');
  assert.equal(added.c1[0].reactions.length, 1);
  const removed = toggleReactionOnMessage(added, 'c1', 'm1', '♡', 'me');
  assert.equal(removed.c1[0].reactions.length, 0);

  const deleted = deleteMessageFromState(baseConversations, removed, 'c1', 'm2');
  assert.equal(deleted.messagesByConv.c1.length, 1);

  const pinned = togglePinConversation(baseConversations, 'c1');
  assert.equal(pinned[0].isPinned, true);
  const muted = toggleMuteConversation(pinned, 'c1');
  assert.equal(muted[0].isMuted, true);
  const read = markConversationRead(muted, 'c1');
  assert.equal(read[0].unreadCount, 0);
  assert.equal(formatDuration(65), '1:05');
});

test('createGroupOrChannelConversation and role/permission management work accurately', () => {
  const owner = {
    id: 'me',
    name: 'Alexandr Reid',
    handle: '@areid',
    role: 'Design Lead',
    initials: 'AR',
    presence: 'online' as const,
    lastSeenLabel: 'Active now',
    bio: '',
    location: 'Cupertino',
  };

  const created = createGroupOrChannelConversation({
    id: 'grp-1',
    kind: 'group',
    name: 'Optical Design Core',
    bio: 'Monochrome fabrication',
    isPublic: true,
    owner,
    selectedMembers: [baseConversations[0].participant],
    timestamp: 10_000,
  });

  assert.equal(created.conversation.kind, 'group');
  assert.equal(created.conversation.members?.length, 2);
  assert.equal(created.conversation.members?.[0].role, 'owner');

  const promoted = updateGroupMemberRole([created.conversation], 'grp-1', 'u1', 'admin');
  assert.equal(promoted[0].members?.[1].role, 'admin');
  assert.equal(promoted[0].members?.[1].permissions.canPinMessages, true);

  const tightened = updateGroupMemberPermissions(promoted, 'grp-1', 'u1', {
    canDeleteMessages: false,
  });
  assert.equal(tightened[0].members?.[1].permissions.canDeleteMessages, false);

  const withAdded = addMemberToConversation(
    tightened,
    'grp-1',
    baseConversations[1].participant
  );
  assert.equal(withAdded[0].members?.length, 3);

  const afterRemove = removeMemberFromConversation(withAdded, 'grp-1', 'u2');
  assert.equal(afterRemove[0].members?.length, 2);

  // Owner cannot be removed
  const ownerSafe = removeMemberFromConversation(afterRemove, 'grp-1', 'me');
  assert.equal(ownerSafe[0].members?.length, 2);
});

test('formatCallEventLabel and voteOnPollMessage support direction and exclusive voting', () => {
  assert.equal(
    formatCallEventLabel({
      mode: 'audio',
      direction: 'incoming',
      durationSeconds: 0,
      status: 'declined',
    }),
    'Incoming Audio Call · Declined'
  );
  assert.equal(
    formatCallEventLabel({
      mode: 'video',
      direction: 'outgoing',
      durationSeconds: 75,
      status: 'completed',
    }),
    'Outgoing Video Call · 1:15'
  );

  const pollMsgs: Record<string, Message[]> = {
    c1: [
      {
        id: 'm-poll',
        conversationId: 'c1',
        senderId: 'me',
        text: '',
        timestamp: 1000,
        status: 'read',
        reactions: [],
        attachment: {
          id: 'att-p',
          type: 'poll',
          poll: {
            question: 'Glass edge profile?',
            options: [
              { id: 'o1', text: '1.2mm Chamfer', voterIds: [] },
              { id: 'o2', text: '2.0mm Curved', voterIds: [] },
            ],
          },
        },
      },
    ],
  };

  const votedFirst = voteOnPollMessage(pollMsgs, 'c1', 'm-poll', 'o1', 'me');
  assert.deepEqual(votedFirst.c1[0].attachment?.poll?.options[0].voterIds, ['me']);

  const switched = voteOnPollMessage(votedFirst, 'c1', 'm-poll', 'o2', 'me');
  assert.deepEqual(switched.c1[0].attachment?.poll?.options[0].voterIds, []);
  assert.deepEqual(switched.c1[0].attachment?.poll?.options[1].voterIds, ['me']);

  const toggledOff = voteOnPollMessage(switched, 'c1', 'm-poll', 'o2', 'me');
  assert.deepEqual(toggledOff.c1[0].attachment?.poll?.options[1].voterIds, []);
});

test('findNearestMatchIndex selects match closest to current viewport center', () => {
  const matchCenters = [110, 480, 920];
  // Scrolled near top -> picks match 0 (top)
  assert.equal(findNearestMatchIndex(matchCenters, 140), 0);
  // Scrolled in middle -> picks match 1
  assert.equal(findNearestMatchIndex(matchCenters, 490), 1);
  // Scrolled near bottom -> picks match 2
  assert.equal(findNearestMatchIndex(matchCenters, 880), 2);
  // Empty list safely returns 0
  assert.equal(findNearestMatchIndex([], 200), 0);
});

test('pruneExpiredMessages and file attachment preview work accurately', () => {
  const sentFile = sendMessageToState(
    baseConversations,
    { c1: [] },
    'c1',
    {
      senderId: 'me',
      text: '',
      timestamp: 5000,
      expiresAt: 10_000,
      attachment: {
        id: 'att-doc',
        type: 'file',
        title: 'Optical_Tolerance_Spec.pdf',
        fileExtension: 'PDF',
        fileSizeLabel: '420 KB',
      },
    },
    'm-file'
  );
  assert.equal(sentFile.conversations[0].lastMessagePreview, 'Document: Optical_Tolerance_Spec.pdf');

  const beforeExpiry = pruneExpiredMessages(sentFile.conversations, sentFile.messagesByConv, 9_500);
  assert.equal(beforeExpiry.changed, false);
  assert.equal(beforeExpiry.messagesByConv.c1.length, 1);

  const afterExpiry = pruneExpiredMessages(sentFile.conversations, sentFile.messagesByConv, 10_500);
  assert.equal(afterExpiry.changed, true);
  assert.equal(afterExpiry.messagesByConv.c1.length, 0);
  assert.equal(afterExpiry.conversations[0].lastMessagePreview, 'Messages expired');
});

test('scheduled message helpers handle seconds, years, formatting, sorting, and updates', () => {
  const baseNow = new Date(2026, 10, 21, 9, 0, 0).getTime(); // Nov 21, 2026 09:00:00
  const in10Sec = addDurationToTimestamp(baseNow, { seconds: 10 });
  const in1Year = addDurationToTimestamp(baseNow, { years: 1 });

  assert.equal(formatScheduleCountdown(in10Sec, baseNow), 'In 10s');
  assert.equal(formatScheduleCountdown(in1Year, baseNow), 'In 1y');
  assert.match(formatScheduledDateTime(in10Sec, baseNow), /^Today, 09:00:10$/);
  assert.match(formatScheduledDateTime(in1Year, baseNow), /2027/);

  const queue: ScheduledMessage[] = [
    {
      id: 's-later',
      conversationId: 'c1',
      text: 'Annual check-in',
      deliverAt: in1Year,
    },
    {
      id: 's-soon',
      conversationId: 'c1',
      text: 'Quick ping',
      deliverAt: in10Sec,
      isSilent: true,
    },
  ];

  const sorted = sortScheduledMessages(queue);
  assert.equal(sorted[0].id, 's-soon');
  assert.equal(sorted[1].id, 's-later');

  const updated = updateScheduledMessageInState(sorted, 's-soon', {
    text: '  Updated ping text  ',
    deliverAt: in1Year + 5000,
    isSilent: false,
  });
  const editedItem = updated.find((s) => s.id === 's-soon');
  assert.equal(editedItem?.text, 'Updated ping text');
  assert.equal(editedItem?.deliverAt, in1Year + 5000);
  assert.equal(editedItem?.isSilent, false);
});

test('folder filtering, unread separator, anonymized forward, and multi-choice polls work accurately', () => {
  const folderConvs: Conversation[] = [
    { ...baseConversations[0], kind: 'direct', folder: 'personal' },
    { ...baseConversations[1], kind: 'group', folder: 'work' },
    {
      ...baseConversations[1],
      id: 'c3',
      kind: 'channel',
      folder: 'work',
      isPinned: false,
      unreadCount: 0,
      participant: { ...baseConversations[1].participant, id: 'u3', name: 'Optical Dispatch' },
    },
  ];

  assert.equal(filterAndSortConversations(folderConvs, '', 'personal').map((c) => c.id).join(','), 'c1');
  assert.equal(filterAndSortConversations(folderConvs, '', 'work').length, 2);
  assert.equal(filterAndSortConversations(folderConvs, '', 'channels').map((c) => c.id).join(','), 'c3');

  const msgs: Message[] = [
    { id: 'm1', conversationId: 'c1', senderId: 'me', text: 'Old', timestamp: 1000, status: 'read', reactions: [] },
    { id: 'm2', conversationId: 'c1', senderId: 'u1', text: 'Unread 1', timestamp: 2000, status: 'delivered', reactions: [] },
    { id: 'm3', conversationId: 'c1', senderId: 'u1', text: 'Unread 2', timestamp: 3000, status: 'delivered', reactions: [] },
  ];
  const withUnread = groupMessagesWithDateSeparators(msgs, 4000, 2);
  const unreadIdx = withUnread.findIndex((i) => i.kind === 'unread-separator');
  assert.ok(unreadIdx > 0);
  const nextAfterUnread = withUnread[unreadIdx + 1];
  assert.equal(nextAfterUnread?.kind, 'message');
  if (nextAfterUnread?.kind === 'message') {
    assert.equal(nextAfterUnread.message.id, 'm2');
  }

  const forwardedAnon = forwardMessagesToConversation(
    folderConvs,
    { c1: msgs, c2: [] },
    'c2',
    [
      {
        ...msgs[1],
        attachment: { id: 'att-img', type: 'image', title: 'Lens', url: 'x.jpg' },
      },
    ],
    'me',
    5000,
    () => 'Claire Vance',
    { hideAuthor: true, hideCaption: true }
  );
  assert.equal(forwardedAnon.messagesByConv.c2[0].forwardedFrom, undefined);
  assert.equal(forwardedAnon.messagesByConv.c2[0].text, '');

  const multiPollMsgs: Record<string, Message[]> = {
    c1: [
      {
        id: 'mp-1',
        conversationId: 'c1',
        senderId: 'me',
        text: '',
        timestamp: 1000,
        status: 'read',
        reactions: [],
        attachment: {
          id: 'att-mp',
          type: 'poll',
          poll: {
            question: 'Select specs',
            isMultipleChoice: true,
            options: [
              { id: 'o1', text: 'Sapphire', voterIds: [] },
              { id: 'o2', text: 'BK7', voterIds: [] },
            ],
          },
        },
      },
    ],
  };
  const v1 = voteOnPollMessage(multiPollMsgs, 'c1', 'mp-1', 'o1', 'me');
  const v2 = voteOnPollMessage(v1, 'c1', 'mp-1', 'o2', 'me');
  assert.deepEqual(v2.c1[0].attachment?.poll?.options[0].voterIds, ['me']);
  assert.deepEqual(v2.c1[0].attachment?.poll?.options[1].voterIds, ['me']);
});

test('view-once, channel comments, join requests, link extraction, offline flush, and batch actions work', () => {
  const convs: Conversation[] = [
    {
      ...baseConversations[0],
      kind: 'group',
      members: [
        {
          profile: {
            id: 'me',
            name: 'Alexandr Reid',
            handle: '@areid',
            role: 'Owner',
            initials: 'AR',
            presence: 'online',
            lastSeenLabel: 'Active now',
            bio: '',
            location: 'Cupertino',
          },
          role: 'owner',
          permissions: {
            canChangeInfo: true,
            canDeleteMessages: true,
            canPinMessages: true,
            canManageCalls: true,
            canInviteUsers: true,
            canPostMessages: true,
          },
        },
      ],
      joinRequests: [
        {
          id: 'jr-1',
          profile: baseConversations[1].participant,
          requestedAt: 1000,
        },
      ],
    },
    baseConversations[1],
  ];

  const approved = approveJoinRequestInState(convs, 'c1', 'jr-1', 'Alexandr Reid', 2000);
  assert.equal(approved[0].joinRequests?.length, 0);
  assert.equal(approved[0].members?.length, 2);
  assert.equal(approved[0].adminLogs?.length, 1);

  const withDeclineReq: Conversation[] = [
    {
      ...approved[0],
      joinRequests: [{ id: 'jr-2', profile: baseConversations[1].participant, requestedAt: 3000 }],
    },
  ];
  const declined = declineJoinRequestInState(withDeclineReq, 'c1', 'jr-2', 'Alexandr Reid', 4000);
  assert.equal(declined[0].joinRequests?.length, 0);
  assert.equal(declined[0].adminLogs?.length, 2);

  const msgs: Record<string, Message[]> = {
    c1: [
      {
        id: 'm-vo',
        conversationId: 'c1',
        senderId: 'u1',
        text: 'Check [Spec](https://vesper.glass/spec) and https://vesper.glass/docs',
        timestamp: 5000,
        status: 'queued',
        reactions: [],
        attachment: { id: 'att-vo', type: 'image', isViewOnce: true, url: 'vo.jpg' },
      },
    ],
  };

  const consumed = markViewOnceConsumedInState(msgs, 'c1', 'm-vo');
  assert.equal(consumed.c1[0].attachment?.viewOnceConsumed, true);

  const commented = addChannelCommentInState(consumed, 'c1', 'm-vo', {
    id: 'cmt-1',
    senderName: 'Alexandr Reid',
    senderInitials: 'AR',
    text: 'Looks clean',
    timestamp: 6000,
  });
  assert.equal(commented.c1[0].comments?.length, 1);

  const flushed = flushQueuedMessagesInState(commented);
  assert.equal(flushed.changed, true);
  assert.equal(flushed.messagesByConv.c1[0].status, 'delivered');

  const links = extractLinksFromMessages(flushed.messagesByConv.c1);
  assert.equal(links.length, 2);

  const batchRead = markConversationsReadBatch(convs, ['c1']);
  assert.equal(batchRead[0].unreadCount, 0);
  const batchMuted = muteConversationsBatch(batchRead, ['c1', 'c2'], true);
  assert.equal(batchMuted[0].isMuted, true);
  assert.equal(batchMuted[1].isMuted, true);
  const batchArchived = archiveConversationsBatch(batchMuted, ['c1']);
  assert.equal(batchArchived[0].isArchived, true);
});

