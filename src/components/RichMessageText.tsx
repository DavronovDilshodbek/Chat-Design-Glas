import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';

interface RichMessageTextProps {
  text: string;
  isOwn?: boolean;
  searchHighlight?: string;
}

const CODE_KEYWORDS = new Set([
  'const',
  'let',
  'var',
  'function',
  'return',
  'if',
  'else',
  'for',
  'while',
  'import',
  'from',
  'export',
  'type',
  'interface',
  'uniform',
  'vec2',
  'vec3',
  'vec4',
  'float',
  'int',
  'bool',
  'void',
  'async',
  'await',
  'class',
  'true',
  'false',
  'null',
]);

function highlightSearchFragment(
  segment: string,
  query: string,
  isOwn: boolean,
  keyPrefix: string
): ReactNode {
  const q = query.trim();
  if (!q) return segment;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = segment.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark
        key={`${keyPrefix}-hl-${idx}`}
        className={`rounded px-0.5 font-medium ${
          isOwn
            ? 'bg-white/30 text-white'
            : 'bg-zinc-900/15 text-zinc-950 dark:bg-white/30 dark:text-white'
        }`}
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function SpoilerSpan({
  content,
  isOwn,
}: {
  content: string;
  isOwn: boolean;
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setRevealed((r) => !r);
      }}
      aria-label={revealed ? 'Hide spoiler text' : 'Reveal spoiler text'}
      title={revealed ? 'Tap to conceal spoiler' : 'Tap to reveal spoiler'}
      className={`relative inline-flex items-center overflow-hidden rounded-md px-1.5 py-0.5 align-baseline text-left transition-all duration-200 touch-manipulation ${
        revealed
          ? isOwn
            ? 'bg-white/15 text-white'
            : 'bg-black/[0.07] text-zinc-900 dark:bg-white/15 dark:text-white'
          : isOwn
            ? 'bg-white/18 text-transparent select-none hover:bg-white/25'
            : 'bg-zinc-900/18 text-transparent select-none hover:bg-zinc-900/24 dark:bg-white/18 dark:hover:bg-white/24'
      }`}
    >
      <span
        className={`relative z-0 transition-all duration-200 ${
          revealed ? 'blur-0 opacity-100 scale-100' : 'blur-[6px] opacity-0 scale-[0.97] select-none'
        }`}
      >
        {content}
      </span>

      {/* Telegram-style Shimmering "Bijir-Bijir" 3-Layer Particle Shroud */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden rounded-md backdrop-blur-[2px] transition-all duration-200 ${
          revealed ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
        }`}
      >
        <span className="tg-spoiler-particles-a" />
        <span className="tg-spoiler-particles-b" />
        <span className="tg-spoiler-particles-c" />
        <span
          className={`tg-spoiler-glow absolute inset-0 ${
            isOwn
              ? 'bg-gradient-to-r from-white/10 via-white/25 to-white/10'
              : 'bg-gradient-to-r from-zinc-900/10 via-white/30 to-zinc-900/10 dark:from-white/10 dark:via-white/25 dark:to-white/10'
          }`}
        />
      </span>
    </button>
  );
}

function CodeBlockCard({
  language,
  code,
  isOwn,
}: {
  language: string;
  code: string;
  isOwn: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    void navigator.clipboard
      ?.writeText(code)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => {});
  };

  const renderSyntaxLine = (line: string, lineIdx: number) => {
    const commentIdx = line.indexOf('//');
    const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
    const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

    const tokens = codePart.split(/(\s+|[(){}[\].,;:=+\-*/<>!]+|"[^"]*"|'[^']*')/g);

    return (
      <div key={lineIdx} className="leading-[1.5]">
        {tokens.map((tok, ti) => {
          if (!tok) return null;
          if (/^["']/.test(tok)) {
            return (
              <span key={ti} className="text-zinc-300 dark:text-zinc-300 italic">
                {tok}
              </span>
            );
          }
          if (/^\d+(\.\d+)?$/.test(tok)) {
            return (
              <span key={ti} className="font-semibold text-white dark:text-zinc-100">
                {tok}
              </span>
            );
          }
          if (CODE_KEYWORDS.has(tok)) {
            return (
              <span key={ti} className="font-semibold text-zinc-100 underline decoration-white/30 underline-offset-2">
                {tok}
              </span>
            );
          }
          return (
            <span key={ti} className="text-zinc-200">
              {tok}
            </span>
          );
        })}
        {commentPart && (
          <span className="italic text-zinc-400">{commentPart}</span>
        )}
      </div>
    );
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`my-2 w-full min-w-0 max-w-full overflow-hidden rounded-2xl border ${
        isOwn
          ? 'border-white/20 bg-black/55'
          : 'border-black/15 bg-zinc-950/92 text-zinc-100 dark:border-white/15 dark:bg-black/65'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[10.5px]">
        <span className="font-mono-tabular uppercase tracking-[0.06em] text-zinc-300">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code block"
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-medium text-white transition-colors hover:bg-white/20"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy Code</span>
            </>
          )}
        </button>
      </div>
      <pre className="lg-scroll overflow-x-auto px-3 py-2.5 font-mono-tabular text-[12px] text-zinc-100">
        <code>{code.split('\n').map((line, i) => renderSyntaxLine(line, i))}</code>
      </pre>
    </div>
  );
}

function parseInlineTokens(
  line: string,
  isOwn: boolean,
  searchHighlight: string,
  keyBase: string
): ReactNode[] {
  const pattern =
    /(\|\|[^|]+\|\||`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|~~[^~]+~~|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()]+)/g;

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenCounter = 0;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        highlightSearchFragment(
          line.slice(lastIndex, match.index),
          searchHighlight,
          isOwn,
          `${keyBase}-t-${tokenCounter++}`
        )
      );
    }

    const token = match[0];
    const tokKey = `${keyBase}-m-${tokenCounter++}`;

    if (token.startsWith('||') && token.endsWith('||')) {
      nodes.push(
        <SpoilerSpan key={tokKey} content={token.slice(2, -2)} isOwn={isOwn} />
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={tokKey}
          className={`rounded-md px-1.5 py-0.5 font-mono-tabular text-[12.5px] ${
            isOwn
              ? 'bg-white/18 text-white'
              : 'bg-black/10 text-zinc-950 dark:bg-white/15 dark:text-zinc-100'
          }`}
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={tokKey} className="font-semibold">
          {highlightSearchFragment(token.slice(2, -2), searchHighlight, isOwn, tokKey)}
        </strong>
      );
    } else if (token.startsWith('__') && token.endsWith('__')) {
      nodes.push(
        <span key={tokKey} className="underline underline-offset-2">
          {highlightSearchFragment(token.slice(2, -2), searchHighlight, isOwn, tokKey)}
        </span>
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push(
        <span key={tokKey} className="line-through opacity-75">
          {highlightSearchFragment(token.slice(2, -2), searchHighlight, isOwn, tokKey)}
        </span>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={tokKey} className="italic">
          {highlightSearchFragment(token.slice(1, -1), searchHighlight, isOwn, tokKey)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(token);
      if (linkMatch) {
        nodes.push(
          <a
            key={tokKey}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className={`underline decoration-1 underline-offset-2 transition-opacity hover:opacity-80 ${
              isOwn ? 'text-white' : 'text-zinc-900 dark:text-white'
            }`}
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(
        <a
          key={tokKey}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`underline decoration-1 underline-offset-2 transition-opacity hover:opacity-80 ${
            isOwn ? 'text-white' : 'text-zinc-900 dark:text-white'
          }`}
        >
          {token}
        </a>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push(
      highlightSearchFragment(
        line.slice(lastIndex),
        searchHighlight,
        isOwn,
        `${keyBase}-end`
      )
    );
  }

  return nodes;
}

export function RichMessageText({
  text,
  isOwn = false,
  searchHighlight = '',
}: RichMessageTextProps) {
  const blockSegments = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="min-w-0 space-y-1 whitespace-pre-wrap break-words">
      {blockSegments.map((segment, segIdx) => {
        if (!segment) return null;

        if (segment.startsWith('```') && segment.endsWith('```') && segment.length >= 6) {
          const inner = segment.slice(3, -3);
          const firstNl = inner.indexOf('\n');
          const lang = firstNl >= 0 ? inner.slice(0, firstNl).trim() : '';
          const code = firstNl >= 0 ? inner.slice(firstNl + 1) : inner;
          return (
            <CodeBlockCard
              key={`code-${segIdx}`}
              language={lang}
              code={code.replace(/\n$/, '')}
              isOwn={isOwn}
            />
          );
        }

        const lines = segment.split('\n');
        return (
          <div key={`txt-${segIdx}`}>
            {lines.map((line, lineIdx) => {
              const trimmedLine = line.trimStart();
              if (trimmedLine.startsWith('> ')) {
                return (
                  <blockquote
                    key={`q-${lineIdx}`}
                    className={`my-1.5 rounded-xl border px-3 py-1.5 text-[13.5px] italic ${
                      isOwn
                        ? 'border-white/22 bg-white/10 text-zinc-100'
                        : 'border-black/10 bg-black/[0.04] text-zinc-700 dark:border-white/14 dark:bg-white/[0.06] dark:text-zinc-300'
                    }`}
                  >
                    {parseInlineTokens(
                      trimmedLine.slice(2),
                      isOwn,
                      searchHighlight,
                      `ql-${segIdx}-${lineIdx}`
                    )}
                  </blockquote>
                );
              }
              return (
                <span key={`ln-${lineIdx}`}>
                  {parseInlineTokens(
                    line,
                    isOwn,
                    searchHighlight,
                    `ln-${segIdx}-${lineIdx}`
                  )}
                  {lineIdx < lines.length - 1 ? '\n' : null}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
