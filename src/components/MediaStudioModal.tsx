import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  Check,
  Copy,
  Crop,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  FastForward,
  Flame,
  MessageSquare,
  Pause,
  Pin,
  PinOff,
  Play,
  Rewind,
  Send,
  Share2,
  Sparkles,
  Sun,
  Type,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { Message, MessageAttachment, UserProfile } from '../types/messenger';
import {
  addDurationToTimestamp,
  formatDuration,
  formatMessageTime,
  formatScheduledDateTime,
} from '../utils/messengerLogic';
import { RichMessageText } from './RichMessageText';

/* ---------------- 1. Built-in Photo Studio Editor (Crop, Adjust, Text, Quality, Spoiler, View-Once) ---------------- */
interface PhotoEditorModalProps {
  fileUrl: string;
  fileName: string;
  onSend: (
    editedUrl: string,
    options: {
      caption: string;
      quality: 'compressed' | 'original';
      isViewOnce: boolean;
      isSpoiler: boolean;
    }
  ) => void;
  onClose: () => void;
}

type AspectPreset = 'original' | '1:1' | '4:3' | '16:9';

export function PhotoEditorModal({
  fileUrl,
  fileName,
  onSend,
  onClose,
}: PhotoEditorModalProps) {
  const [aspect, setAspect] = useState<AspectPreset>('original');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(106);
  const [grayscale, setGrayscale] = useState(100);
  const [overlayText, setOverlayText] = useState('');
  const [caption, setCaption] = useState('');
  const [quality, setQuality] = useState<'compressed' | 'original'>('compressed');
  const [isViewOnce, setIsViewOnce] = useState(false);
  const [isSpoiler, setIsSpoiler] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.src = fileUrl;
  }, [fileUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let srcW = img.naturalWidth || 800;
    let srcH = img.naturalHeight || 600;
    let targetRatio = srcW / Math.max(1, srcH);
    if (aspect === '1:1') targetRatio = 1;
    if (aspect === '4:3') targetRatio = 4 / 3;
    if (aspect === '16:9') targetRatio = 16 / 9;

    let cropW = srcW;
    let cropH = srcH;
    if (srcW / srcH > targetRatio) {
      cropW = Math.round(srcH * targetRatio);
    } else {
      cropH = Math.round(srcW / targetRatio);
    }
    const sx = Math.round((srcW - cropW) / 2);
    const sy = Math.round((srcH - cropH) / 2);

    const maxDim = quality === 'original' ? 1400 : 720;
    const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
    canvas.width = Math.max(240, Math.round(cropW * scale));
    canvas.height = Math.max(180, Math.round(cropH * scale));

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) grayscale(${grayscale}%)`;
    ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, canvas.width, canvas.height);
    ctx.filter = 'none';

    if (overlayText.trim()) {
      const fontSize = Math.max(20, Math.round(canvas.width * 0.055));
      ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const yPos = canvas.height * 0.84;
      const metrics = ctx.measureText(overlayText.trim());
      const pillW = Math.min(canvas.width - 32, metrics.width + 28);
      const pillH = fontSize + 18;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
      ctx.beginPath();
      ctx.roundRect((canvas.width - pillW) / 2, yPos - pillH / 2, pillW, pillH, 999);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(overlayText.trim(), canvas.width / 2, yPos);
    }
  }, [imgLoaded, aspect, brightness, contrast, grayscale, overlayText, quality]);

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    let outUrl = fileUrl;
    if (canvas && imgLoaded) {
      try {
        outUrl = canvas.toDataURL('image/jpeg', quality === 'original' ? 0.96 : 0.78);
      } catch {
        outUrl = fileUrl;
      }
    }
    onSend(outUrl, { caption, quality, isViewOnce, isSpoiler });
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Built-in Photo Editor"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-2 sm:p-4 backdrop-blur-xl dark:bg-black/82"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover lg-scroll flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-y-auto rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Photo Studio Editor
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Crop, grade tone, stamp text, and choose compression or 1× view-once
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo editor"
            className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-center overflow-hidden rounded-2xl border border-black/10 bg-zinc-950 p-2 dark:border-white/15">
          <canvas
            ref={canvasRef}
            data-testid="photo-editor-canvas"
            className="max-h-64 w-auto rounded-xl object-contain"
          />
        </div>

        {/* Crop & Tone Controls */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 dark:border-white/10 dark:bg-white/[0.04]">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-zinc-600 dark:text-zinc-400">
              <Crop className="h-3.5 w-3.5" />
              <span>Crop Aspect</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {(['original', '1:1', '4:3', '16:9'] as AspectPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAspect(preset)}
                  className={`rounded-xl py-1.5 text-[11px] font-semibold transition-all ${
                    aspect === preset
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                      : 'bg-white/60 text-zinc-700 hover:bg-white dark:bg-black/40 dark:text-zinc-300'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2">
              <Type className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <input
                type="text"
                value={overlayText}
                onChange={(e) => setOverlayText(e.target.value)}
                placeholder="Overlay text stamp..."
                aria-label="Overlay text stamp"
                className="h-9 sm:h-8 w-full rounded-xl border border-black/10 bg-white/75 px-2.5 text-[16px] sm:text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/12 dark:bg-black/40 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-black/10 bg-black/[0.03] p-3 dark:border-white/10 dark:bg-white/[0.04]">
            <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
              <span className="inline-flex items-center gap-1">
                <Sun className="h-3 w-3" /> Brightness
              </span>
              <span className="font-mono-tabular">{brightness}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={150}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              aria-label="Brightness"
              className="lg-range-slider w-full"
            />

            <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
              <span>Contrast</span>
              <span className="font-mono-tabular">{contrast}%</span>
            </div>
            <input
              type="range"
              min={60}
              max={160}
              value={contrast}
              onChange={(e) => setContrast(Number(e.target.value))}
              aria-label="Contrast"
              className="lg-range-slider w-full"
            />

            <div className="flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-300">
              <span>Monochrome</span>
              <span className="font-mono-tabular">{grayscale}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={grayscale}
              onChange={(e) => setGrayscale(Number(e.target.value))}
              aria-label="Monochrome filter"
              className="lg-range-slider w-full"
            />
          </div>
        </div>

        {/* Quality, View-Once, Spoiler Options */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-black/10 bg-black/[0.04] p-0.5 dark:border-white/12 dark:bg-white/[0.05]">
            <button
              type="button"
              onClick={() => setQuality('compressed')}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                quality === 'compressed'
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              Compressed (Fast)
            </button>
            <button
              type="button"
              onClick={() => setQuality('original')}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                quality === 'original'
                  ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              Original (RAW / 4K)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsViewOnce((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all ${
              isViewOnce
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                : 'border-black/10 bg-white/60 text-zinc-700 dark:border-white/15 dark:bg-white/[0.05] dark:text-zinc-300'
            }`}
          >
            <Flame className="h-3 w-3" />
            <span>1× View-Once</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSpoiler((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all ${
              isSpoiler
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-black'
                : 'border-black/10 bg-white/60 text-zinc-700 dark:border-white/15 dark:bg-white/[0.05] dark:text-zinc-300'
            }`}
          >
            <EyeOff className="h-3 w-3" />
            <span>Spoiler Blur</span>
          </button>
        </div>

        <div className="mt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={`Add caption for ${fileName}...`}
            aria-label="Photo caption"
            className="h-10 flex-1 rounded-2xl border border-black/10 bg-white/75 px-3.5 text-[16px] sm:text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/14 dark:bg-black/40 dark:text-white"
          />
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-zinc-900 px-5 text-xs font-semibold text-white shadow-md transition-transform active:scale-95 dark:bg-white dark:text-black"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Send Photo</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- 2. In-App Document / Code / Markdown Viewer ---------------- */
interface DocumentViewerModalProps {
  attachment: MessageAttachment;
  onClose: () => void;
}

export function DocumentViewerModal({ attachment, onClose }: DocumentViewerModalProps) {
  const [copied, setCopied] = useState(false);
  const content =
    attachment.fileContentPreview ||
    `# ${attachment.title ?? 'Document'}\n\nFile Type: ${attachment.fileExtension ?? 'FILE'}\nSize: ${attachment.fileSizeLabel ?? 'Unknown'}\n\n> In-app Liquid Glass preview rendered cleanly without external tools.`;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Document viewer: ${attachment.title ?? 'File'}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-2 sm:p-4 backdrop-blur-xl dark:bg-black/80"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover flex max-h-[86dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="lg-crystal-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-900 dark:text-white">
              <FileCode2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-display text-sm font-semibold text-zinc-900 dark:text-white">
                {attachment.title ?? 'Studio Document'}
              </h3>
              <p className="font-mono-tabular text-[11px] text-zinc-500 dark:text-zinc-400">
                {[attachment.fileExtension, attachment.fileSizeLabel].filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(content).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                });
              }}
              className="lg-crystal-control inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium text-zinc-800 dark:text-zinc-100"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            {attachment.url && (
              <a
                href={attachment.url}
                download={attachment.title ?? 'document'}
                className="lg-crystal-control inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium text-zinc-800 dark:text-zinc-100"
              >
                <Download className="h-3 w-3" />
                <span>Download</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close document viewer"
              className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="lg-scroll mt-4 flex-1 overflow-y-auto rounded-2xl border border-black/10 bg-black/[0.04] p-4 text-xs text-zinc-900 dark:border-white/12 dark:bg-black/45 dark:text-zinc-100">
          {attachment.fileExtension?.toUpperCase() === 'MD' ? (
            <RichMessageText text={content} />
          ) : (
            <pre className="whitespace-pre-wrap break-words font-mono-tabular text-[12px] leading-relaxed">
              {content}
            </pre>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- 3. Interactive Video Player Modal (Double-Tap +/-10s & Hold 2x Speed) ---------------- */
interface VideoPlayerModalProps {
  title?: string;
  durationSeconds?: number;
  isCircular?: boolean;
  url?: string;
  onClose: () => void;
}

export function VideoPlayerModal({
  title = 'Circular Video Note',
  durationSeconds = 18,
  isCircular = true,
  url,
  onClose,
}: VideoPlayerModalProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentSec, setCurrentSec] = useState(0);
  const [isHold2x, setIsHold2x] = useState(false);
  const [skipBadge, setSkipBadge] = useState<string | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!isPlaying) return;
    const rate = isHold2x ? 2 : 1;
    const id = window.setInterval(() => {
      setCurrentSec((s) => {
        const next = s + 0.25 * rate;
        if (next >= durationSeconds) return 0;
        return next;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [isPlaying, isHold2x, durationSeconds]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = isHold2x ? 2 : 1;
    }
  }, [isHold2x]);

  const handleSeek = (delta: number) => {
    setCurrentSec((prev) => Math.max(0, Math.min(durationSeconds, prev + delta)));
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(
        0,
        Math.min(durationSeconds, videoRef.current.currentTime + delta)
      );
    }
    setSkipBadge(delta > 0 ? '+10s' : '-10s');
    window.setTimeout(() => setSkipBadge(null), 650);
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Video player: ${title}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-2xl"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover relative w-full max-w-md overflow-hidden rounded-[32px] p-5"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-white">
              {title}
            </h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Double-tap edges for ±10s · Press & hold for 2× speed
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-full text-zinc-800 dark:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Interactive Stage with Double-Tap Left/Right & Hold-to-2x */}
        <div
          onPointerDown={() => {
            holdTimerRef.current = window.setTimeout(() => setIsHold2x(true), 240);
          }}
          onPointerUp={() => {
            if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
            setIsHold2x(false);
          }}
          onPointerLeave={() => {
            if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
            setIsHold2x(false);
          }}
          className="relative mt-4 flex h-64 select-none items-center justify-center overflow-hidden rounded-3xl border border-white/20 bg-zinc-950"
        >
          {url && !url.startsWith('sim:') ? (
            <video
              ref={videoRef}
              src={url}
              autoPlay
              loop
              muted
              playsInline
              className={
                isCircular
                  ? 'h-52 w-52 rounded-full border-2 border-white/45 object-cover grayscale'
                  : 'h-full w-full object-contain grayscale'
              }
            />
          ) : (
            <div
              className={`relative flex items-center justify-center overflow-hidden border-2 border-white/45 bg-gradient-to-br from-zinc-800 via-zinc-900 to-black ${
                isCircular ? 'h-52 w-52 rounded-full' : 'h-full w-full rounded-2xl'
              }`}
            >
              <div
                style={{
                  transform: `scale(${1 + Math.sin(currentSec * 1.5) * 0.06}) rotate(${currentSec * 14}deg)`,
                }}
                className="h-32 w-32 rounded-full border border-white/25 bg-white/[0.06] backdrop-blur-md transition-transform duration-200"
              />
              <span className="font-mono-tabular absolute text-xs font-semibold text-white/90">
                {formatDuration(currentSec)} / {formatDuration(durationSeconds)}
              </span>
            </div>
          )}

          {/* Left & Right Double-Tap Zones */}
          <button
            type="button"
            onDoubleClick={(e) => {
              e.stopPropagation();
              handleSeek(-10);
            }}
            aria-label="Rewind 10 seconds on double tap"
            className="absolute inset-y-0 left-0 w-1/2 cursor-pointer bg-transparent"
          />
          <button
            type="button"
            onDoubleClick={(e) => {
              e.stopPropagation();
              handleSeek(10);
            }}
            aria-label="Fast forward 10 seconds on double tap"
            className="absolute inset-y-0 right-0 w-1/2 cursor-pointer bg-transparent"
          />

          {isHold2x && (
            <div className="pointer-events-none absolute top-3 rounded-full bg-white/90 px-3 py-1 font-mono-tabular text-[11px] font-bold text-black shadow-lg">
              2× Speed
            </div>
          )}

          {skipBadge && (
            <div className="pointer-events-none absolute rounded-full bg-black/75 px-3.5 py-1.5 font-mono-tabular text-xs font-bold text-white">
              {skipBadge}
            </div>
          )}
        </div>

        {/* Controls Bar */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleSeek(-10)}
            aria-label="Rewind 10 seconds"
            className="lg-crystal-control flex h-9 w-9 items-center justify-center rounded-full text-zinc-800 dark:text-white"
          >
            <Rewind className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-white dark:bg-white dark:text-black"
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => handleSeek(10)}
            aria-label="Forward 10 seconds"
            className="lg-crystal-control flex h-9 w-9 items-center justify-center rounded-full text-zinc-800 dark:text-white"
          >
            <FastForward className="h-4 w-4" />
          </button>

          <input
            type="range"
            min={0}
            max={durationSeconds}
            step={0.5}
            value={currentSec}
            onChange={(e) => setCurrentSec(Number(e.target.value))}
            aria-label="Video playback progress"
            className="lg-range-slider mx-2 flex-1"
          />

          <span className="font-mono-tabular text-[11px] text-zinc-600 dark:text-zinc-300">
            {formatDuration(currentSec)}
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- 4. Channel Post Statistics & Reach Graphs ---------------- */
export function ChannelStatsModal({
  message,
  channelName,
  onClose,
}: {
  message: Message;
  channelName: string;
  onClose: () => void;
}) {
  const views = message.viewsCount ?? 860;
  const shares = message.sharesCount ?? 24;
  const commentsCount = message.comments?.length ?? 0;
  const reactionsCount = message.reactions.reduce((acc, r) => acc + r.userIds.length, 0);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Channel Post Statistics"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-2 sm:p-4 backdrop-blur-xl dark:bg-black/80"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover w-full max-w-md rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-zinc-800 dark:text-white" />
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Post Analytics · {channelName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close statistics"
            className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-center dark:border-white/10 dark:bg-white/[0.04]">
            <Eye className="mx-auto h-4 w-4 text-zinc-600 dark:text-zinc-300" />
            <div className="font-mono-tabular mt-1 text-lg font-bold text-zinc-900 dark:text-white">
              {views}
            </div>
            <div className="text-[10.5px] text-zinc-500">Views</div>
          </div>
          <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-center dark:border-white/10 dark:bg-white/[0.04]">
            <Share2 className="mx-auto h-4 w-4 text-zinc-600 dark:text-zinc-300" />
            <div className="font-mono-tabular mt-1 text-lg font-bold text-zinc-900 dark:text-white">
              {shares}
            </div>
            <div className="text-[10.5px] text-zinc-500">Shares</div>
          </div>
          <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-center dark:border-white/10 dark:bg-white/[0.04]">
            <Sparkles className="mx-auto h-4 w-4 text-zinc-600 dark:text-zinc-300" />
            <div className="font-mono-tabular mt-1 text-lg font-bold text-zinc-900 dark:text-white">
              {reactionsCount + commentsCount}
            </div>
            <div className="text-[10.5px] text-zinc-500">Engagement</div>
          </div>
        </div>

        {/* Monochrome SVG Reach Growth Curve */}
        <div className="mt-4 rounded-2xl border border-black/10 bg-black/[0.03] p-3.5 dark:border-white/10 dark:bg-white/[0.04]">
          <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
            <span>24h Reach Curve</span>
            <span className="font-mono-tabular text-zinc-900 dark:text-zinc-200">+28.4% growth</span>
          </div>
          <svg viewBox="0 0 280 72" className="h-20 w-full overflow-visible">
            <path
              d="M0,62 C35,58 55,44 90,40 C125,36 145,22 185,20 C220,18 245,8 280,5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-zinc-900 dark:text-white"
            />
            <path
              d="M0,62 C35,58 55,44 90,40 C125,36 145,22 185,20 C220,18 245,8 280,5 L280,72 L0,72 Z"
              fill="currentColor"
              className="text-zinc-900/10 dark:text-white/12"
            />
          </svg>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- 5. Channel Discussion Comments Modal ---------------- */
export function ChannelCommentsModal({
  message,
  channelName,
  onAddComment,
  onClose,
}: {
  message: Message;
  channelName: string;
  currentUser: UserProfile;
  onAddComment: (text: string) => void;
  onClose: () => void;
}) {
  const [commentText, setCommentText] = useState('');
  const comments = message.comments ?? [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = commentText.trim();
    if (!clean) return;
    onAddComment(clean);
    setCommentText('');
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Channel Post Comments"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-2 sm:p-4 backdrop-blur-xl dark:bg-black/80"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-zinc-800 dark:text-white" />
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Discussion · {comments.length}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2 rounded-2xl border border-black/10 bg-black/[0.03] px-3 py-2 text-xs text-zinc-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
          <div className="font-semibold text-zinc-900 dark:text-white">{channelName}</div>
          <div className="line-clamp-2 mt-0.5">{message.text || message.attachment?.title}</div>
        </div>

        <div className="lg-scroll mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {comments.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              No discussion comments yet. Start the conversation below.
            </p>
          ) : (
            comments.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-white/60 bg-white/45 p-3 dark:border-white/10 dark:bg-white/[0.05]"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-zinc-900 dark:text-white">
                    {c.senderName}
                  </span>
                  <span className="font-mono-tabular text-zinc-500 dark:text-zinc-400">
                    {formatMessageTime(c.timestamp)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-800 dark:text-zinc-200">{c.text}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Write a comment..."
            aria-label="Write a channel comment"
            className="h-10 flex-1 rounded-full border border-black/10 bg-white/80 px-3.5 text-[16px] sm:text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/15 dark:bg-black/45 dark:text-white"
          />
          <button
            type="submit"
            disabled={!commentText.trim()}
            aria-label="Post comment"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-white disabled:opacity-40 dark:bg-white dark:text-black"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- 6. All Pinned Messages Window ---------------- */
export function PinnedMessagesModal({
  messages,
  onJumpTo,
  onUnpin,
  onClose,
}: {
  messages: Message[];
  onJumpTo: (messageId: string) => void;
  onUnpin: (messageId: string) => void;
  onClose: () => void;
}) {
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="All Pinned Messages"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-2 sm:p-4 backdrop-blur-xl dark:bg-black/80"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover flex max-h-[86dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pin className="h-4 w-4 text-zinc-800 dark:text-white" />
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Pinned Messages ({messages.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pinned messages"
            className="lg-crystal-control flex h-8 w-8 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="lg-scroll mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
          {messages.map((m) => (
            <div
              key={m.id}
              className="flex items-start justify-between gap-2 rounded-2xl border border-white/65 bg-white/50 p-3 dark:border-white/10 dark:bg-white/[0.05]"
            >
              <button
                type="button"
                onClick={() => {
                  onJumpTo(m.id);
                  onClose();
                }}
                className="min-w-0 flex-1 text-left"
              >
                <div className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                  {m.senderName ?? (m.senderId === 'me' ? 'You' : 'Member')} · {formatMessageTime(m.timestamp)}
                </div>
                <div className="mt-0.5 line-clamp-2 text-xs text-zinc-900 dark:text-white">
                  {m.text || m.attachment?.title || 'Attachment'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onUnpin(m.id)}
                aria-label="Unpin message"
                className="lg-crystal-control flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
              >
                <PinOff className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- 7. Schedule Call / Voice Event Modal ---------------- */
export function ScheduleCallModal({
  conversationName,
  onConfirm,
  onClose,
}: {
  conversationName: string;
  onConfirm: (title: string, mode: 'audio' | 'video', startsAt: number) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(`${conversationName} Sync`);
  const [mode, setMode] = useState<'audio' | 'video'>('video');
  const [startsAt, setStartsAt] = useState(() =>
    addDurationToTimestamp(Date.now(), { minutes: 15 })
  );

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Schedule Call Event"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-2 sm:p-4 backdrop-blur-xl dark:bg-black/80"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        onClick={(e) => e.stopPropagation()}
        className="lg-popover w-full max-w-sm rounded-t-[28px] sm:rounded-[28px] p-4 sm:p-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-zinc-800 dark:text-white" />
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Schedule Voice / Video Call
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close schedule call"
            className="lg-crystal-control flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full text-zinc-700 dark:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Event title..."
            aria-label="Call event title"
            className="h-10 w-full rounded-2xl border border-black/10 bg-white/80 px-3 text-[16px] sm:text-xs font-medium text-zinc-900 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
          />

          <div className="grid grid-cols-2 gap-2">
            {(['audio', 'video'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-2xl py-2 text-xs font-semibold capitalize ${
                  mode === m
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-black'
                    : 'lg-crystal-control text-zinc-700 dark:text-zinc-300'
                }`}
              >
                {m} Call
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {[
              { label: '+15 min', mins: 15 },
              { label: '+1 hour', mins: 60 },
              { label: 'Tomorrow', mins: 24 * 60 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() =>
                  setStartsAt(addDurationToTimestamp(Date.now(), { minutes: p.mins }))
                }
                className="lg-crystal-control rounded-xl py-1.5 text-[11px] font-medium text-zinc-800 dark:text-zinc-200"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-black/10 bg-black/[0.03] px-3 py-2 text-xs text-zinc-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300">
            Starts: <span className="font-semibold">{formatScheduledDateTime(startsAt)}</span>
          </div>

          <button
            type="button"
            onClick={() => onConfirm(title.trim() || 'Studio Call', mode, startsAt)}
            className="w-full rounded-full bg-zinc-900 py-2.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
          >
            Schedule & Notify Thread
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
