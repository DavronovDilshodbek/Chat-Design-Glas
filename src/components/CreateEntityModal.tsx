import { useState } from 'react';
import {
  Check,
  Crown,
  Globe,
  Lock,
  Megaphone,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { ConversationKind, UserProfile } from '../types/messenger';
import { Avatar } from './Avatar';

interface CreateEntityModalProps {
  initialKind: Extract<ConversationKind, 'group' | 'channel'>;
  currentUser: UserProfile;
  contacts: UserProfile[];
  onCreate: (params: {
    kind: Extract<ConversationKind, 'group' | 'channel'>;
    name: string;
    bio: string;
    handleSlug: string;
    isPublic: boolean;
    selectedMembers: UserProfile[];
  }) => void;
  onClose: () => void;
}

export function CreateEntityModal({
  initialKind,
  currentUser,
  contacts,
  onCreate,
  onClose,
}: CreateEntityModalProps) {
  const [kind, setKind] = useState<Extract<ConversationKind, 'group' | 'channel'>>(
    initialKind
  );
  const [name, setName] = useState('');
  const [handleSlug, setHandleSlug] = useState('');
  const [bio, setBio] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([
    contacts[0]?.id ?? '',
  ].filter(Boolean));
  const [error, setError] = useState('');

  const availableContacts = contacts.filter((c) => c.id !== currentUser.id);

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(
        kind === 'channel'
          ? 'Please enter a channel title.'
          : 'Please enter a group name.'
      );
      return;
    }
    const members = availableContacts.filter((c) => selectedIds.includes(c.id));
    onCreate({
      kind,
      name: name.trim(),
      bio: bio.trim(),
      handleSlug: handleSlug.trim(),
      isPublic,
      selectedMembers: members,
    });
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Create ${kind}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-2 sm:p-4 backdrop-blur-lg dark:bg-black/75"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover lg-scroll max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] sm:rounded-[30px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="lg-crystal-control flex h-9 w-9 items-center justify-center rounded-2xl text-zinc-900 dark:text-white">
              {kind === 'channel' ? (
                <Megaphone className="h-4 w-4 stroke-[1.8]" />
              ) : (
                <Users className="h-4 w-4 stroke-[1.8]" />
              )}
            </span>
            <div>
              <h3 className="font-display text-base font-semibold tracking-[-0.015em] text-zinc-900 dark:text-white">
                {kind === 'channel' ? 'New Channel' : 'New Group'}
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Created with full Owner & Admin governance controls
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="lg-crystal-control flex h-9 w-9 items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Group vs Channel Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl border border-white/60 bg-black/[0.04] p-1 dark:border-white/10 dark:bg-black/40">
          <button
            type="button"
            onClick={() => setKind('group')}
            className={`flex h-9 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all ${
              kind === 'group'
                ? 'bg-white text-zinc-950 shadow-sm dark:bg-white/[0.16] dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Group</span>
          </button>
          <button
            type="button"
            onClick={() => setKind('channel')}
            className={`flex h-9 items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all ${
              kind === 'channel'
                ? 'bg-white text-zinc-950 shadow-sm dark:bg-white/[0.16] dark:text-white'
                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>Channel</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="entity-name-input"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              {kind === 'channel' ? 'Channel Name' : 'Group Name'}
            </label>
            <input
              id="entity-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder={
                kind === 'channel'
                  ? 'e.g. Monochrome Architecture Journal'
                  : 'e.g. Optical Lens Engineering'
              }
              autoFocus
              className="h-11 w-full rounded-2xl border border-white/75 bg-white/70 px-3.5 text-[16px] sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900/35 focus:outline-none dark:border-white/14 dark:bg-black/40 dark:text-white dark:placeholder:text-zinc-500"
            />
            {error && (
              <p className="mt-1 text-[11px] font-medium text-zinc-900 dark:text-zinc-200">
                {error}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="entity-handle-input"
                className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                Public Handle (optional)
              </label>
              <input
                id="entity-handle-input"
                type="text"
                value={handleSlug}
                onChange={(e) => setHandleSlug(e.target.value)}
                placeholder="vesper_studio"
                className="h-10 w-full rounded-2xl border border-white/75 bg-white/70 px-3.5 text-[16px] sm:text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/14 dark:bg-black/40 dark:text-white dark:placeholder:text-zinc-500"
              />
            </div>

            <div>
              <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Access Type
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`flex h-10 items-center justify-center gap-1.5 rounded-2xl border text-xs font-medium transition-all ${
                    isPublic
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white/35 dark:bg-white/[0.16]'
                      : 'border-white/70 bg-white/55 text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Public</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`flex h-10 items-center justify-center gap-1.5 rounded-2xl border text-xs font-medium transition-all ${
                    !isPublic
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white/35 dark:bg-white/[0.16]'
                      : 'border-white/70 bg-white/55 text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-400'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Private</span>
                </button>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="entity-bio-input"
              className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
            >
              Description
            </label>
            <textarea
              id="entity-bio-input"
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Purpose, rules, or broadcast topic..."
              className="w-full resize-none rounded-2xl border border-white/75 bg-white/70 px-3.5 py-2.5 text-[16px] sm:text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/14 dark:bg-black/40 dark:text-white dark:placeholder:text-zinc-500"
            />
          </div>

          {/* Owner Badge Preview */}
          <div className="flex items-center justify-between rounded-2xl border border-white/70 bg-white/50 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.04]">
            <div className="flex items-center gap-2.5">
              <Avatar
                name={currentUser.name}
                initials={currentUser.initials}
                size="sm"
                showPresence={false}
              />
              <div>
                <div className="text-xs font-semibold text-zinc-900 dark:text-white">
                  {currentUser.name}
                </div>
                <div className="text-[10.5px] text-zinc-500 dark:text-zinc-400">
                  Full admin & ownership rights
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-1 text-[10.5px] font-semibold text-white dark:bg-white dark:text-black">
              <Crown className="h-3 w-3" />
              <span>Owner</span>
            </span>
          </div>

          {/* Select Members */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                {kind === 'channel' ? 'Initial Subscribers' : 'Add Members'}
              </span>
              <span className="font-mono-tabular text-[11px] text-zinc-500 dark:text-zinc-400">
                {selectedIds.length} selected
              </span>
            </div>
            <div className="lg-scroll max-h-40 space-y-1 overflow-y-auto rounded-2xl border border-white/70 bg-white/40 p-1.5 dark:border-white/10 dark:bg-black/30">
              {availableContacts.map((person) => {
                const picked = selectedIds.includes(person.id);
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => toggleMember(person.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors ${
                      picked
                        ? 'bg-white/85 shadow-sm dark:bg-white/[0.12]'
                        : 'hover:bg-white/50 dark:hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar
                        name={person.name}
                        initials={person.initials}
                        size="sm"
                        presence={person.presence}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-zinc-900 dark:text-white">
                          {person.name}
                        </div>
                        <div className="truncate text-[10.5px] text-zinc-500 dark:text-zinc-400">
                          {person.role}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        picked
                          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                          : 'border-zinc-400/50 dark:border-white/25'
                      }`}
                    >
                      {picked && <Check className="h-3 w-3 stroke-[2.5]" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="lg-crystal-control rounded-full px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-zinc-900 px-5 py-2 text-xs font-semibold text-white shadow-md transition-transform active:scale-95 dark:bg-white dark:text-black"
            >
              {kind === 'channel' ? 'Create Channel' : 'Create Group'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
