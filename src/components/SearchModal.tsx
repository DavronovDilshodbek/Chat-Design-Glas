import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Clock,
  FileText,
  Image as ImageIcon,
  MapPin,
  Megaphone,
  Mic,
  Search,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  Conversation,
  GlobalSearchCategory,
  Message,
} from '../types/messenger';
import {
  formatConversationTimestamp,
  formatDuration,
  searchMessagesAcrossConversations,
} from '../utils/messengerLogic';
import { Avatar } from './Avatar';

interface SearchModalProps {
  conversations: Conversation[];
  messagesByConv: Record<string, Message[]>;
  onSelectConversation: (convId: string) => void;
  onSelectHit: (convId: string, messageId: string) => void;
  onClose: () => void;
}

const CATEGORIES: { id: GlobalSearchCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'chats', label: 'Chats' },
  { id: 'groups', label: 'Groups' },
  { id: 'media', label: 'Media' },
  { id: 'voice', label: 'Voice' },
  { id: 'places', label: 'Places' },
];

const QUICK_SUGGESTIONS = ['refraction', 'sapphire', 'pavilion', 'glass'];

export function SearchModal({
  conversations,
  messagesByConv,
  onSelectConversation,
  onSelectHit,
  onClose,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GlobalSearchCategory>('all');
  const [recentQueries, setRecentQueries] = useState<string[]>([
    'sapphire',
    'monochrome',
    'pavilion',
  ]);

  const matchingConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations.filter((c) => {
      if (category === 'groups' && c.kind !== 'group' && c.kind !== 'channel') {
        return false;
      }
      if (category === 'chats' && (c.kind === 'group' || c.kind === 'channel')) {
        return false;
      }
      if (category === 'media' || category === 'voice' || category === 'places') {
        return false;
      }
      if (!q) return true;
      return (
        c.participant.name.toLowerCase().includes(q) ||
        c.participant.handle.toLowerCase().includes(q) ||
        c.participant.role.toLowerCase().includes(q)
      );
    });
  }, [conversations, query, category]);

  const messageHits = useMemo(
    () =>
      searchMessagesAcrossConversations(
        conversations,
        messagesByConv,
        query,
        null,
        category
      ),
    [conversations, messagesByConv, query, category]
  );

  const commitRecent = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setRecentQueries((prev) =>
      [clean, ...prev.filter((x) => x !== clean)].slice(0, 5)
    );
  };

  const renderHighlighted = (text: string) => {
    const trimmed = query.trim();
    if (!trimmed) return text;
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
    return parts.map((part, idx) =>
      part.toLowerCase() === trimmed.toLowerCase() ? (
        <mark
          key={idx}
          className="rounded bg-zinc-900/15 px-1 font-semibold text-zinc-950 dark:bg-white/25 dark:text-white"
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const isAttachmentCategory =
    category === 'media' || category === 'voice' || category === 'places';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Global Telegram-style search screen"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col bg-white/12 backdrop-blur-[4px] dark:bg-black/22"
    >
      <div className="mx-auto flex h-full w-full max-w-4xl flex-col px-2 py-2 sm:px-5 sm:py-4">
        {/* Top Floating Search Bar (Icon-only Back Button + Fluid Input + Category Tabs) */}
        <header className="lg-floating-header shrink-0 rounded-[24px] p-2.5 sm:rounded-[26px] sm:p-3.5">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back from search"
              title="Back"
              className="lg-crystal-control flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full text-zinc-800 hover:text-zinc-950 active:scale-95 dark:text-zinc-100 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4 sm:h-[18px] sm:w-[18px] stroke-[1.9]" />
            </button>

            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-zinc-600 dark:text-zinc-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search chats, groups, media..."
                aria-label="Global search input"
                autoFocus
                className="h-10 sm:h-11 w-full rounded-full border border-black/15 bg-white/55 pl-10 pr-9 text-[16px] sm:text-sm text-zinc-900 placeholder:text-zinc-500 shadow-[inset_0_1.5px_0_rgba(255,255,255,0.95)] focus:border-zinc-900/35 focus:outline-none dark:border-white/18 dark:bg-black/42 dark:text-white dark:placeholder:text-zinc-400 dark:shadow-none dark:focus:border-white/38"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-zinc-500 hover:bg-black/10 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Responsive Segmented Category Strip */}
          <div className="lg-scroll mt-2.5 flex items-center gap-1 sm:gap-1.5 overflow-x-auto pb-0.5">
            {CATEGORIES.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`relative shrink-0 rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-medium transition-colors ${
                    active
                      ? 'text-white'
                      : 'lg-crystal-control text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="global-search-cat"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      className="lg-crystal-control-active absolute inset-0 rounded-full"
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Recent Queries Strip */}
          {!query.trim() && !isAttachmentCategory && recentQueries.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                  <Clock className="h-3 w-3" />
                  Recent:
                </span>
                {recentQueries.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="lg-crystal-control rounded-full px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                  >
                    {term}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setRecentQueries([])}
                className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              >
                Clear
              </button>
            </div>
          )}

          {!query.trim() && !isAttachmentCategory && recentQueries.length === 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-0.5">
              <span className="mr-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
                <Clock className="h-3 w-3" />
                Try:
              </span>
              {QUICK_SUGGESTIONS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="lg-crystal-control rounded-full px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                >
                  {term}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Scrollable Liquid Glass Results Surface */}
        <div className="lg-surface-shell lg-scroll relative mt-2.5 sm:mt-3 flex-1 min-h-0 overflow-y-auto rounded-[24px] sm:rounded-[28px] p-3 sm:p-5">
          <div className="space-y-5">
            {/* Quick Access / Matching Spaces Grid */}
            {matchingConversations.length > 0 && (
              <section>
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-600 dark:text-zinc-400">
                    {query.trim() ? 'Matching Chats & Spaces' : 'Quick Access'}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-zinc-600 dark:text-zinc-400">
                    {matchingConversations.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {matchingConversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        if (query.trim()) commitRecent(query);
                        onSelectConversation(conv.id);
                        onClose();
                      }}
                      className="lg-crystal-control flex items-center gap-2.5 rounded-2xl px-2.5 py-2.5 text-left transition-transform active:scale-[0.97]"
                    >
                      <Avatar
                        name={conv.participant.name}
                        initials={conv.participant.initials}
                        size="sm"
                        presence={conv.participant.presence}
                        showPresence={conv.kind !== 'group' && conv.kind !== 'channel'}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          {conv.kind === 'group' && (
                            <Users className="h-3 w-3 shrink-0 text-zinc-600 dark:text-zinc-300" />
                          )}
                          {conv.kind === 'channel' && (
                            <Megaphone className="h-3 w-3 shrink-0 text-zinc-600 dark:text-zinc-300" />
                          )}
                          <span className="truncate font-display text-xs font-semibold text-zinc-900 dark:text-white">
                            {conv.participant.name}
                          </span>
                        </div>
                        <span className="block truncate text-[10.5px] text-zinc-600 dark:text-zinc-400">
                          {conv.participant.handle}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Messages / Media / Voice / Places Hits */}
            <section>
              <div className="mb-2.5 flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-600 dark:text-zinc-400">
                  {category === 'media'
                    ? 'Shared Monochrome Media'
                    : category === 'voice'
                      ? 'Voice Notes'
                      : category === 'places'
                        ? 'Shared Locations'
                        : 'Messages'}
                </span>
                {(query.trim() || isAttachmentCategory) && (
                  <span className="font-mono-tabular text-[11px] text-zinc-600 dark:text-zinc-400">
                    {messageHits.length} found
                  </span>
                )}
              </div>

              {!query.trim() && !isAttachmentCategory ? (
                <div className="rounded-2xl border border-black/10 bg-white/35 px-4 py-8 text-center dark:border-white/10 dark:bg-white/[0.04]">
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Type to search across all conversations, or pick Media / Voice / Places above.
                  </p>
                </div>
              ) : messageHits.length === 0 ? (
                <div className="rounded-2xl border border-black/10 bg-white/35 py-10 text-center text-xs text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400">
                  No results matched in this category.
                </div>
              ) : category === 'media' ? (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {messageHits.map(({ message, conversation }, idx) => (
                    <motion.button
                      key={message.id}
                      type="button"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{
                        duration: 0.18,
                        delay: Math.min(idx * 0.03, 0.16),
                      }}
                      onClick={() => {
                        if (query.trim()) commitRecent(query);
                        onSelectHit(conversation.id, message.id);
                        onClose();
                      }}
                      className="group relative overflow-hidden rounded-2xl border border-black/12 bg-white/45 text-left shadow-sm transition-transform hover:scale-[1.015] active:scale-[0.98] dark:border-white/14 dark:bg-white/[0.05]"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-200 dark:bg-zinc-900">
                        {message.attachment?.url ? (
                          <img
                            src={message.attachment.url}
                            alt={message.attachment.title ?? 'Media'}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover grayscale transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-zinc-500">
                            <ImageIcon className="h-6 w-6" />
                          </div>
                        )}
                      </div>
                      <div className="px-2.5 py-2">
                        <div className="truncate font-display text-xs font-semibold text-zinc-900 dark:text-white">
                          {message.attachment?.title || conversation.participant.name}
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2 text-[10.5px] text-zinc-600 dark:text-zinc-400">
                          <span className="truncate">{conversation.participant.name}</span>
                          <span className="font-mono-tabular shrink-0">
                            {formatConversationTimestamp(message.timestamp)}
                          </span>
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {messageHits.map(({ message, conversation }, idx) => {
                    const snippet =
                      message.text ||
                      message.attachment?.poll?.question ||
                      message.attachment?.title ||
                      message.attachment?.subtitle ||
                      'Attachment';

                    return (
                      <motion.button
                        key={message.id}
                        type="button"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.18,
                          delay: Math.min(idx * 0.02, 0.16),
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        onClick={() => {
                          if (query.trim()) commitRecent(query);
                          onSelectHit(conversation.id, message.id);
                          onClose();
                        }}
                        className="group flex w-full items-center gap-3 rounded-2xl border border-black/10 bg-white/55 px-3 py-2.5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-all hover:border-black/20 hover:bg-white/80 dark:border-white/10 dark:bg-white/[0.05] dark:shadow-none dark:hover:border-white/22 dark:hover:bg-white/[0.10]"
                      >
                        {message.attachment?.type === 'image' &&
                        message.attachment.url ? (
                          <img
                            src={message.attachment.url}
                            alt={message.attachment.title ?? 'Media'}
                            referrerPolicy="no-referrer"
                            className="h-10 w-10 shrink-0 rounded-xl border border-black/10 object-cover grayscale dark:border-white/15"
                          />
                        ) : (
                          <Avatar
                            name={conversation.participant.name}
                            initials={conversation.participant.initials}
                            size="sm"
                            presence={conversation.participant.presence}
                            showPresence={false}
                          />
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-display text-xs font-semibold text-zinc-900 dark:text-white">
                              {conversation.participant.name}
                              {message.senderName && conversation.kind === 'group' && (
                                <span className="ml-1.5 font-normal text-zinc-500 dark:text-zinc-400">
                                  · {message.senderName}
                                </span>
                              )}
                            </span>
                            <span className="font-mono-tabular shrink-0 text-[10.5px] text-zinc-600 dark:text-zinc-400">
                              {formatConversationTimestamp(message.timestamp)}
                            </span>
                          </div>

                          <div className="mt-0.5 flex items-center gap-1.5">
                            {message.attachment?.type === 'image' && (
                              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-400" />
                            )}
                            {message.attachment?.type === 'audio' && (
                              <Mic className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-400" />
                            )}
                            {message.attachment?.type === 'location' && (
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-400" />
                            )}
                            {message.attachment?.type === 'poll' && (
                              <BarChart3 className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-400" />
                            )}
                            {message.attachment?.type === 'file' && (
                              <FileText className="h-3.5 w-3.5 shrink-0 text-zinc-600 dark:text-zinc-400" />
                            )}
                            <p className="line-clamp-2 text-xs text-zinc-700 dark:text-zinc-300">
                              {renderHighlighted(snippet)}
                              {message.attachment?.type === 'audio' &&
                                ` (${formatDuration(message.attachment.durationSeconds ?? 0)})`}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100 dark:text-zinc-300" />
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
