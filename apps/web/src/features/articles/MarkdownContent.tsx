import { Fragment, type ReactElement, type ReactNode } from 'react';
import { resolveMediaUrl } from '@/lib/api';

function isSafeHref(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return false;
  }
  if ((trimmed.startsWith('/') && !trimmed.startsWith('//')) || trimmed.startsWith('#')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[([^\]\n]+)\]\(([^)\s]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = tokenRegex.exec(text);
  let keyCounter = 0;

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `inline-${String(keyCounter)}`;
    keyCounter += 1;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="rounded-sm border border-slate-200 bg-slate-100/90 px-1.5 py-0.5 font-mono text-[0.88em] text-slate-800 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-slate-900 dark:text-slate-100">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic text-slate-800 dark:text-slate-200">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2];
      const href = match[3];
      if (isSafeHref(href)) {
        const external = href.startsWith('http://') || href.startsWith('https://');
        nodes.push(
          <a
            key={key}
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noreferrer noopener' : undefined}
            className="underline decoration-[#ea7c9c]/80 underline-offset-4 transition-colors hover:text-[#b54569] dark:hover:text-[#f3a0b8]"
          >
            {label}
          </a>,
        );
      } else {
        nodes.push(label);
      }
    }

    lastIndex = match.index + token.length;
    match = tokenRegex.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

interface MarkdownBlockProps {
  readonly content: string;
}

export function MarkdownBlock({ content }: MarkdownBlockProps): ReactElement {
  const trimmed = content.trim();

  // Fenced code block
  const fenceMatch = /^```([a-zA-Z0-9_-]*)\n([\s\S]*?)\n?```$/.exec(trimmed);
  if (fenceMatch !== null) {
    const lang = fenceMatch[1] ?? '';
    const code = fenceMatch[2] ?? '';
    return (
      <div className="overflow-hidden border border-slate-200 bg-slate-950 text-slate-100 dark:border-slate-700/80 dark:bg-[#090d14]">
        {lang !== '' ? (
          <div className="border-b border-slate-800 px-3.5 py-1.5 font-mono text-[11px] text-slate-400">
            {lang}
          </div>
        ) : null}
        <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6">
          <code>{code}</code>
        </pre>
      </div>
    );
  }

  // Horizontal rule
  if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) {
    return <hr className="my-2 border-slate-200 dark:border-slate-800" />;
  }

  // Standalone Markdown image
  const imgMatch = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(trimmed);
  if (imgMatch !== null) {
    const alt = imgMatch[1] ?? '';
    const src = imgMatch[2] ?? '';
    if (isSafeHref(src)) {
      return (
        <figure className="space-y-2">
          <div className="overflow-hidden border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70">
            <img
              src={resolveMediaUrl(src)}
              alt={alt !== '' ? alt : '文章插图'}
              referrerPolicy="no-referrer"
              className="mx-auto max-h-[520px] w-auto object-contain"
            />
          </div>
          {alt !== '' ? (
            <figcaption className="text-center font-mono text-xs text-slate-500 dark:text-slate-400">
              {alt}
            </figcaption>
          ) : null}
        </figure>
      );
    }
  }

  // Subheadings (### or ####)
  const h3Match = /^###\s+(.+)$/.exec(trimmed);
  if (h3Match?.[1] !== undefined) {
    return (
      <h3 className="pt-1 text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-100">
        {renderInline(h3Match[1].trim())}
      </h3>
    );
  }

  const h4Match = /^####\s+(.+)$/.exec(trimmed);
  if (h4Match?.[1] !== undefined) {
    return (
      <h4 className="text-sm font-semibold text-slate-900 sm:text-base dark:text-slate-100">
        {renderInline(h4Match[1].trim())}
      </h4>
    );
  }

  const lines = trimmed.split('\n');

  // Blockquote
  if (lines.every((line) => line.trim().startsWith('>'))) {
    const quoteLines = lines.map((line) => line.trim().replace(/^>\s?/, ''));
    return (
      <blockquote className="border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm leading-7 text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/50 dark:text-slate-300">
        {quoteLines.map((line, i) => (
          <Fragment key={i}>
            {i > 0 ? <br /> : null}
            {renderInline(line)}
          </Fragment>
        ))}
      </blockquote>
    );
  }

  // Unordered list
  if (lines.every((line) => /^[-*+]\s+/.test(line.trim()))) {
    return (
      <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-slate-700 sm:text-base dark:text-slate-300">
        {lines.map((line, i) => (
          <li key={i}>{renderInline(line.trim().replace(/^[-*+]\s+/, ''))}</li>
        ))}
      </ul>
    );
  }

  // Ordered list
  if (lines.every((line) => /^\d+\.\s+/.test(line.trim()))) {
    return (
      <ol className="list-decimal space-y-1.5 pl-5 text-[15px] leading-7 text-slate-700 sm:text-base dark:text-slate-300">
        {lines.map((line, i) => (
          <li key={i}>{renderInline(line.trim().replace(/^\d+\.\s+/, ''))}</li>
        ))}
      </ol>
    );
  }

  // Standard paragraph (preserving single line breaks)
  return (
    <p>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? <br /> : null}
          {renderInline(line)}
        </Fragment>
      ))}
    </p>
  );
}
