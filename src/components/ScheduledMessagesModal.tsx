import { useEffect, useMemo, useState } from 'react';
import {
  BellOff,
  Calendar,
  CalendarClock,
  Check,
  Clock,
  FileText,
  Image as ImageIcon,
  MapPin,
  Minus,
  Pencil,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { ScheduledMessage } from '../types/messenger';
import {
  addDurationToTimestamp,
  formatScheduleCountdown,
  formatScheduledDateTime,
  sortScheduledMessages,
} from '../utils/messengerLogic';

function toDateInputValue(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear().toString().padStart(4, '0');
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildTimestampFromParts(
  dateStr: string,
  hour: number,
  minute: number,
  second: number
): number {
  const [yStr, mStr, dStr] = dateStr.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const day = Number(dStr);
  if (!y || !m || !day) return Date.now() + 60_000;
  return new Date(y, m - 1, day, hour, minute, second, 0).getTime();
}

interface SchedulePickerModalProps {
  mode?: 'create' | 'reschedule';
  recipientName: string;
  previewText: string;
  initialDeliverAt?: number;
  initialSilent?: boolean;
  onConfirm: (deliverAt: number, isSilent: boolean) => void;
  onClose: () => void;
}

export function SchedulePickerModal({
  mode = 'create',
  recipientName,
  previewText,
  initialDeliverAt,
  initialSilent = false,
  onConfirm,
  onClose,
}: SchedulePickerModalProps) {
  const [nowTick, setNowTick] = useState(() => Date.now());
  const defaultTarget = useMemo(
    () =>
      initialDeliverAt && initialDeliverAt > Date.now()
        ? initialDeliverAt
        : Date.now() + 60_000,
    [initialDeliverAt]
  );

  const [dateStr, setDateStr] = useState(() => toDateInputValue(defaultTarget));
  const [hour, setHour] = useState(() => new Date(defaultTarget).getHours());
  const [minute, setMinute] = useState(() => new Date(defaultTarget).getMinutes());
  const [second, setSecond] = useState(() => new Date(defaultTarget).getSeconds());
  const [isSilent, setIsSilent] = useState(initialSilent);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const applyTimestamp = (ts: number) => {
    const d = new Date(ts);
    setDateStr(toDateInputValue(ts));
    setHour(d.getHours());
    setMinute(d.getMinutes());
    setSecond(d.getSeconds());
  };

  const targetTimestamp = useMemo(
    () => buildTimestampFromParts(dateStr, hour, minute, second),
    [dateStr, hour, minute, second]
  );

  const isFuture = targetTimestamp > nowTick + 1000;
  const minDateStr = toDateInputValue(nowTick);
  const maxDateStr = toDateInputValue(addDurationToTimestamp(nowTick, { years: 5 }));

  const quickPresets = [
    {
      label: 'In 10s',
      getTs: () => addDurationToTimestamp(Date.now(), { seconds: 10 }),
    },
    {
      label: 'In 1m',
      getTs: () => addDurationToTimestamp(Date.now(), { minutes: 1 }),
    },
    {
      label: 'In 5m',
      getTs: () => addDurationToTimestamp(Date.now(), { minutes: 5 }),
    },
    {
      label: 'In 1h',
      getTs: () => addDurationToTimestamp(Date.now(), { hours: 1 }),
    },
    {
      label: 'Tomorrow 09:00',
      getTs: () => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        d.setHours(9, 0, 0, 0);
        return d.getTime();
      },
    },
    {
      label: '+1 Week',
      getTs: () => addDurationToTimestamp(Date.now(), { days: 7 }),
    },
    {
      label: '+1 Month',
      getTs: () => addDurationToTimestamp(Date.now(), { months: 1 }),
    },
    {
      label: '+1 Year',
      getTs: () => addDurationToTimestamp(Date.now(), { years: 1 }),
    },
  ];

  const adjustTimeField = (
    unit: 'hour' | 'minute' | 'second',
    delta: number
  ) => {
    const nextTs = addDurationToTimestamp(targetTimestamp, {
      hours: unit === 'hour' ? delta : 0,
      minutes: unit === 'minute' ? delta : 0,
      seconds: unit === 'second' ? delta : 0,
    });
    applyTimestamp(nextTs);
  };

  const handleConfirm = () => {
    if (!isFuture) return;
    onConfirm(targetTimestamp, isSilent);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-2 backdrop-blur-md dark:bg-black/75 sm:p-4"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 8 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'reschedule' ? 'Reschedule message' : 'Schedule message'}
        className="lg-popover lg-scroll max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        {/* Header */}
        <div className="mb-3.5 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold tracking-tight text-zinc-900 dark:text-white">
              {mode === 'reschedule' ? 'Reschedule Message' : 'Schedule Message'}
            </h3>
            <p className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
              To {recipientName} · Pick any second, hour, day, or year
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close schedule picker"
            className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Message Mini Preview */}
        <div className="mb-3.5 rounded-2xl border border-black/10 bg-black/[0.04] px-3.5 py-2 dark:border-white/10 dark:bg-white/[0.04]">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-zinc-500 dark:text-zinc-400">
            Message Preview
          </div>
          <div className="mt-0.5 truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
            {previewText || 'Attachment'}
          </div>
        </div>

        {/* Quick Time Presets (10s -> 1 Year) */}
        <div className="mb-3.5">
          <div className="mb-1.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
            Quick Jump
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {quickPresets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyTimestamp(preset.getTs())}
                className="lg-crystal-control rounded-xl px-2 py-2 sm:py-1.5 text-[11px] font-semibold text-zinc-800 transition-transform active:scale-95 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Exact Date Picker + Year/Month/Day Shift Controls */}
        <div className="mb-3 rounded-2xl border border-black/10 bg-black/[0.03] p-3 dark:border-white/10 dark:bg-white/[0.04]">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label
              htmlFor="schedule-date-input"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Date</span>
            </label>
            <div className="flex items-center gap-1">
              {[
                { label: '+1d', delta: { days: 1 } },
                { label: '+1mo', delta: { months: 1 } },
                { label: '+1y', delta: { years: 1 } },
              ].map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={() =>
                    applyTimestamp(addDurationToTimestamp(targetTimestamp, step.delta))
                  }
                  className="rounded-lg border border-black/10 bg-white/70 px-2 py-0.5 text-[10.5px] font-semibold text-zinc-700 transition-colors hover:bg-white dark:border-white/12 dark:bg-white/10 dark:text-zinc-200 dark:hover:bg-white/20"
                >
                  {step.label}
                </button>
              ))}
            </div>
          </div>

          <input
            id="schedule-date-input"
            type="date"
            value={dateStr}
            min={minDateStr}
            max={maxDateStr}
            onChange={(e) => {
              if (e.target.value) setDateStr(e.target.value);
            }}
            aria-label="Schedule date"
            className="h-10 sm:h-9 w-full rounded-xl border border-black/12 bg-white/80 px-3 text-[16px] sm:text-xs font-semibold text-zinc-900 focus:outline-none dark:border-white/14 dark:bg-black/45 dark:text-white dark:[color-scheme:dark]"
          />

          {/* Exact Hour : Minute : Second Steppers */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
              <Clock className="h-3.5 w-3.5" />
              <span>Time (Hour : Min : Sec)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    key: 'hour',
                    label: 'Hour',
                    value: hour,
                    max: 23,
                    setter: setHour,
                  },
                  {
                    key: 'minute',
                    label: 'Min',
                    value: minute,
                    max: 59,
                    setter: setMinute,
                  },
                  {
                    key: 'second',
                    label: 'Sec',
                    value: second,
                    max: 59,
                    setter: setSecond,
                  },
                ] as const
              ).map((field) => (
                <div
                  key={field.key}
                  className="flex flex-col items-center rounded-xl border border-black/10 bg-white/75 px-2 py-1.5 dark:border-white/12 dark:bg-black/40"
                >
                  <span className="text-[9.5px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    {field.label}
                  </span>
                  <div className="mt-1 flex w-full items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => adjustTimeField(field.key, -1)}
                      aria-label={`Decrease ${field.label}`}
                      className="flex h-6 w-6 items-center justify-center rounded-lg text-zinc-600 hover:bg-black/10 dark:text-zinc-300 dark:hover:bg-white/12"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={field.max}
                      value={field.value.toString().padStart(2, '0')}
                      aria-label={`Schedule ${field.label}`}
                      onChange={(e) => {
                        const raw = parseInt(e.target.value, 10);
                        if (Number.isNaN(raw)) {
                          field.setter(0);
                          return;
                        }
                        field.setter(Math.max(0, Math.min(field.max, raw)));
                      }}
                      className="font-mono-tabular w-9 bg-transparent text-center text-sm font-bold text-zinc-900 focus:outline-none dark:text-white [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={() => adjustTimeField(field.key, 1)}
                      aria-label={`Increase ${field.label}`}
                      className="flex h-6 w-6 items-center justify-center rounded-lg text-zinc-600 hover:bg-black/10 dark:text-zinc-300 dark:hover:bg-white/12"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Silent Delivery Toggle */}
        <button
          type="button"
          onClick={() => setIsSilent((s) => !s)}
          className={`mb-4 flex w-full items-center justify-between rounded-2xl border px-3.5 py-2 text-xs font-medium transition-colors ${
            isSilent
              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
              : 'border-black/10 bg-black/[0.04] text-zinc-700 hover:bg-black/[0.07] dark:border-white/12 dark:bg-white/[0.05] dark:text-zinc-300'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <BellOff className="h-3.5 w-3.5" />
            <span>Send without sound</span>
          </span>
          <span className="text-[11px] font-semibold">
            {isSilent ? 'On' : 'Off'}
          </span>
        </button>

        {/* Live Status & Confirm */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1 text-[11.5px]">
            <span className="text-zinc-500 dark:text-zinc-400">
              {isFuture
                ? formatScheduledDateTime(targetTimestamp, nowTick)
                : 'Select a time in the future'}
            </span>
            {isFuture && (
              <span className="font-mono-tabular rounded-full border border-black/10 bg-black/[0.05] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800 dark:border-white/14 dark:bg-white/10 dark:text-zinc-100">
                {formatScheduleCountdown(targetTimestamp, nowTick)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!isFuture}
            onClick={handleConfirm}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 text-xs font-semibold text-white shadow-md transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-black dark:shadow-[0_0_24px_rgba(255,255,255,0.22)]"
          >
            <CalendarClock className="h-4 w-4" />
            <span>
              {mode === 'reschedule'
                ? 'Save New Time'
                : isFuture
                  ? `Schedule · ${formatScheduledDateTime(targetTimestamp, nowTick)}`
                  : 'Choose Future Time'}
            </span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

interface ScheduledMessagesModalProps {
  recipientName: string;
  scheduledMessages: ScheduledMessage[];
  onEditText: (id: string, newText: string) => void;
  onReschedule: (id: string, deliverAt: number, isSilent: boolean) => void;
  onSendNow: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function ScheduledMessagesModal({
  recipientName,
  scheduledMessages,
  onEditText,
  onReschedule,
  onSendNow,
  onDelete,
  onClose,
}: ScheduledMessagesModalProps) {
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [reschedulingItem, setReschedulingItem] = useState<ScheduledMessage | null>(
    null
  );

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (reschedulingItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingId) {
          setEditingId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, editingId, reschedulingItem]);

  const sortedItems = useMemo(
    () => sortScheduledMessages(scheduledMessages),
    [scheduledMessages]
  );

  const handleSaveEdit = (item: ScheduledMessage) => {
    const trimmed = editingDraft.trim();
    if (!trimmed && !item.attachment) return;
    onEditText(item.id, trimmed);
    setEditingId(null);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.14 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-2 backdrop-blur-md dark:bg-black/75 sm:p-4"
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0, y: 8 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Scheduled Messages"
          className="lg-popover flex max-h-[86dvh] w-full max-w-lg flex-col rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
        >
          {/* Header */}
          <div className="mb-3.5 flex shrink-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="lg-crystal-control flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-zinc-800 dark:text-zinc-100">
                <CalendarClock className="h-4 w-4 stroke-[1.8]" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display truncate text-base font-semibold tracking-tight text-zinc-900 dark:text-white">
                  Scheduled Messages
                </h3>
                <p className="truncate text-[11.5px] text-zinc-500 dark:text-zinc-400">
                  {recipientName} · {sortedItems.length}{' '}
                  {sortedItems.length === 1 ? 'message' : 'messages'} queued
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close scheduled messages"
              className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Queue */}
          <div className="lg-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
            {sortedItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[22px] border border-black/10 bg-black/[0.03] px-5 py-10 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <div className="lg-crystal-control mb-3 flex h-12 w-12 items-center justify-center rounded-2xl text-zinc-600 dark:text-zinc-300">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <div className="text-sm font-semibold text-zinc-900 dark:text-white">
                  No scheduled messages
                </div>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  Type a message and hold the Send (↑) button to schedule it for
                  10 seconds, tomorrow, or even a year ahead.
                </p>
              </div>
            ) : (
              sortedItems.map((item) => {
                const isEditing = editingId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-[22px] border border-black/10 bg-white/65 p-3.5 transition-colors dark:border-white/12 dark:bg-white/[0.05]"
                  >
                    {/* Top Meta Row */}
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setReschedulingItem(item)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-black/[0.05] px-2.5 py-1 text-[11px] font-semibold text-zinc-800 transition-colors hover:bg-black/[0.09] dark:border-white/14 dark:bg-white/10 dark:text-zinc-100 dark:hover:bg-white/16"
                      >
                        <Clock className="h-3 w-3" />
                        <span>{formatScheduledDateTime(item.deliverAt, nowTick)}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        {item.isSilent && (
                          <span
                            title="Silent delivery"
                            className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-black/[0.04] px-2 py-0.5 text-[10.5px] font-medium text-zinc-600 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-300"
                          >
                            <BellOff className="h-2.5 w-2.5" />
                            <span>Silent</span>
                          </span>
                        )}
                        <span className="font-mono-tabular rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10.5px] font-semibold text-white dark:bg-white dark:text-black">
                          {formatScheduleCountdown(item.deliverAt, nowTick)}
                        </span>
                      </div>
                    </div>

                    {/* Reply Preview */}
                    {item.replyTo && (
                      <div className="mb-2 rounded-xl border-l-2 border-zinc-400 bg-black/[0.04] px-2.5 py-1 text-[11px] dark:border-zinc-500 dark:bg-white/[0.05]">
                        <div className="font-semibold text-zinc-700 dark:text-zinc-200">
                          {item.replyTo.senderName}
                        </div>
                        <div className="truncate text-zinc-500 dark:text-zinc-400">
                          {item.replyTo.previewText}
                        </div>
                      </div>
                    )}

                    {/* Attachment Badge */}
                    {item.attachment && (
                      <div className="mb-2 inline-flex items-center gap-1.5 rounded-xl border border-black/10 bg-black/[0.04] px-2.5 py-1 text-[11px] font-medium text-zinc-700 dark:border-white/12 dark:bg-white/[0.06] dark:text-zinc-200">
                        {item.attachment.type === 'image' ? (
                          <ImageIcon className="h-3.5 w-3.5" />
                        ) : item.attachment.type === 'location' ? (
                          <MapPin className="h-3.5 w-3.5" />
                        ) : (
                          <FileText className="h-3.5 w-3.5" />
                        )}
                        <span className="truncate max-w-[220px]">
                          {item.attachment.title ?? 'Attachment'}
                        </span>
                      </div>
                    )}

                    {/* Message Body or Inline Editor */}
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          value={editingDraft}
                          onChange={(e) => setEditingDraft(e.target.value)}
                          aria-label="Edit scheduled message text"
                          autoFocus
                          className="w-full resize-none rounded-xl border border-black/15 bg-white/85 px-3 py-2 text-[16px] sm:text-xs leading-relaxed text-zinc-900 focus:outline-none dark:border-white/18 dark:bg-black/45 dark:text-white"
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="lg-crystal-control rounded-full px-3 py-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-300"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(item)}
                            className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-3 py-1 text-[11px] font-semibold text-white dark:bg-white dark:text-black"
                          >
                            <Check className="h-3 w-3" />
                            <span>Save</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      item.text && (
                        <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-zinc-900 dark:text-zinc-100">
                          {item.text}
                        </p>
                      )
                    )}

                    {/* Actions Row */}
                    {!isEditing && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-black/[0.06] pt-2.5 dark:border-white/[0.08]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.id);
                              setEditingDraft(item.text);
                            }}
                            aria-label="Edit scheduled message"
                            className="lg-crystal-control inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setReschedulingItem(item)}
                            aria-label="Change scheduled time"
                            className="lg-crystal-control inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-zinc-800 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
                          >
                            <Clock className="h-3 w-3" />
                            <span>Time</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(item.id)}
                            aria-label="Delete scheduled message"
                            className="lg-crystal-control inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onSendNow(item.id)}
                          aria-label="Send scheduled message now"
                          className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-3 py-1 text-[11px] font-semibold text-white transition-transform active:scale-95 dark:bg-white dark:text-black"
                        >
                          <Send className="h-3 w-3" />
                          <span>Send Now</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      </motion.div>

      {reschedulingItem && (
        <SchedulePickerModal
          mode="reschedule"
          recipientName={recipientName}
          previewText={
            reschedulingItem.text ||
            reschedulingItem.attachment?.title ||
            'Scheduled attachment'
          }
          initialDeliverAt={reschedulingItem.deliverAt}
          initialSilent={Boolean(reschedulingItem.isSilent)}
          onConfirm={(deliverAt, isSilent) => {
            onReschedule(reschedulingItem.id, deliverAt, isSilent);
            setReschedulingItem(null);
          }}
          onClose={() => setReschedulingItem(null)}
        />
      )}
    </>
  );
}
