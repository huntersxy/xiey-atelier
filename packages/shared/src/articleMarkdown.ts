import { type ArticleSection } from './schemas/site.ts';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugifyAscii(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function makeUniqueSectionId(base: string, used: Set<string>, index: number): string {
  const initial = SLUG_REGEX.test(base) ? base : `section-${String(index + 1)}`;
  if (!used.has(initial)) {
    used.add(initial);
    return initial;
  }
  let suffix = 2;
  while (used.has(`${initial}-${String(suffix)}`)) {
    suffix += 1;
  }
  const unique = `${initial}-${String(suffix)}`;
  used.add(unique);
  return unique;
}

export function sectionsToMarkdown(sections: readonly ArticleSection[]): string {
  if (sections.length === 0) {
    return '';
  }

  return sections
    .map((section, idx) => {
      const body = section.paragraphs.join('\n\n').trim();
      const heading = section.heading.trim();
      if (idx === 0 && sections.length === 1 && (heading === '' || heading === '正文')) {
        return body;
      }
      return `## ${heading}\n\n${body}`;
    })
    .join('\n\n')
    .trim();
}

function splitMarkdownIntoBlocks(raw: string): string[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: string[] = [];
  let current: string[] = [];
  let inFence = false;

  const flush = (): void => {
    const joined = current.join('\n').trim();
    if (joined !== '') {
      blocks.push(joined);
    }
    current = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      if (!inFence && current.length > 0) {
        flush();
      }
      current.push(line);
      inFence = !inFence;
      if (!inFence) {
        flush();
      }
      continue;
    }

    if (inFence) {
      current.push(line);
      continue;
    }

    if (trimmed === '') {
      flush();
    } else {
      current.push(line);
    }
  }

  flush();
  return blocks;
}

export function markdownToSections(
  markdown: string,
  previousSections: readonly ArticleSection[] = [],
): ArticleSection[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const rawSections: { heading: string; lines: string[] }[] = [];
  let current: { heading: string; lines: string[] } | null = null;
  let inFence = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      inFence = !inFence;
    }

    if (!inFence) {
      const headingMatch = /^##\s+(.+?)\s*#*$/.exec(trimmed);
      if (headingMatch !== null) {
        const headingText = headingMatch[1]?.trim() ?? '';
        if (headingText !== '') {
          current = { heading: headingText.slice(0, 120), lines: [] };
          rawSections.push(current);
          continue;
        }
      }
    }

    if (current === null) {
      if (trimmed === '') {
        continue;
      }
      current = { heading: '正文', lines: [line] };
      rawSections.push(current);
    } else {
      current.lines.push(line);
    }
  }

  const previousIdByHeading = new Map<string, string>();
  for (const prev of previousSections) {
    if (!previousIdByHeading.has(prev.heading) && SLUG_REGEX.test(prev.id)) {
      previousIdByHeading.set(prev.heading, prev.id);
    }
  }

  const usedIds = new Set<string>();
  const sections: ArticleSection[] = [];

  for (const item of rawSections) {
    const paragraphs = splitMarkdownIntoBlocks(item.lines.join('\n'));
    if (paragraphs.length === 0) {
      continue;
    }
    const preserved = previousIdByHeading.get(item.heading);
    const candidate =
      preserved ??
      (item.heading === '正文' && sections.length === 0 ? 'intro' : slugifyAscii(item.heading));
    const id = makeUniqueSectionId(candidate, usedIds, sections.length);
    sections.push({
      id,
      heading: item.heading,
      paragraphs,
    });
  }

  return sections;
}

export function countArticleChars(markdown: string): number {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]/g, ' ');
  const cjkCount = (plain.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g) ?? []).length;
  const latinWords = (plain.match(/[a-zA-Z0-9]+/g) ?? []).length;
  return cjkCount + latinWords;
}

export function estimateReadingMinutes(markdown: string): number {
  const units = countArticleChars(markdown);
  if (units === 0) {
    return 1;
  }
  return Math.max(1, Math.ceil(units / 320));
}

export function extractExcerptFromMarkdown(markdown: string, maxLength = 160): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let inFence = false;
  const proseParts: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence || trimmed === '' || trimmed.startsWith('#') || trimmed.startsWith('![')) {
      continue;
    }
    const cleaned = trimmed
      .replace(/^[-*+]\s+/, '')
      .replace(/^\d+\.\s+/, '')
      .replace(/^>\s*/, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[*_`~]/g, '')
      .trim();
    if (cleaned !== '') {
      proseParts.push(cleaned);
    }
    if (proseParts.join(' ').length >= maxLength) {
      break;
    }
  }

  const combined = proseParts.join(' ').replace(/\s+/g, ' ').trim();
  if (combined.length <= maxLength) {
    return combined;
  }
  return `${combined.slice(0, maxLength - 1).trimEnd()}…`;
}

export function generateSlugFromTitle(title: string, publishedAt: string): string {
  const ascii = slugifyAscii(title);
  if (ascii.length >= 3 && SLUG_REGEX.test(ascii)) {
    return ascii;
  }
  const datePart = /^\d{4}-\d{2}-\d{2}$/.test(publishedAt)
    ? publishedAt.replace(/-/g, '')
    : new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.random().toString(36).slice(2, 6);
  return `post-${datePart}-${randomSuffix}`;
}

export interface ImportedMarkdownArticle {
  readonly title?: string;
  readonly slug?: string;
  readonly category?: string;
  readonly tags?: readonly string[];
  readonly publishedAt?: string;
  readonly excerpt?: string;
  readonly featured?: boolean;
  readonly body: string;
}

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function parseMarkdownFileWithFrontmatter(
  raw: string,
  filename = '',
): ImportedMarkdownArticle {
  const normalized = raw.replace(/\r\n/g, '\n');
  let body = normalized;
  let title: string | undefined;
  let slug: string | undefined;
  let category: string | undefined;
  let tags: string[] | undefined;
  let publishedAt: string | undefined;
  let excerpt: string | undefined;
  let featured: boolean | undefined;

  const fmMatch = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);
  if (fmMatch !== null) {
    const fmBlock = fmMatch[1] ?? '';
    body = fmMatch[2] ?? '';

    const fmLines = fmBlock.split('\n');
    let readingTagList = false;

    for (const line of fmLines) {
      if (readingTagList) {
        const listItem = /^\s*-\s+(.+)$/.exec(line);
        if (listItem !== null) {
          const tagValue = stripQuotes(listItem[1] ?? '');
          if (tagValue !== '') {
            tags = [...(tags ?? []), tagValue];
          }
          continue;
        }
        readingTagList = false;
      }

      const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line);
      if (kv === null) {
        continue;
      }
      const key = (kv[1] ?? '').toLowerCase();
      const rawVal = (kv[2] ?? '').trim();

      if (key === 'title' && rawVal !== '') {
        title = stripQuotes(rawVal).slice(0, 120);
      } else if (key === 'slug' && rawVal !== '') {
        const candidate = slugifyAscii(stripQuotes(rawVal));
        if (SLUG_REGEX.test(candidate)) {
          slug = candidate;
        }
      } else if ((key === 'category' || key === 'categories') && rawVal !== '') {
        category = stripQuotes(rawVal.replace(/^\[|\]$/g, '').split(',')[0] ?? '').slice(0, 32);
      } else if (key === 'tags') {
        if (rawVal === '') {
          readingTagList = true;
          tags = [];
        } else {
          tags = rawVal
            .replace(/^\[|\]$/g, '')
            .split(',')
            .map((t) => stripQuotes(t).slice(0, 24))
            .filter((t) => t !== '');
        }
      } else if (
        (key === 'date' || key === 'publishedat' || key === 'published_at') &&
        rawVal !== ''
      ) {
        const dateMatch = /(\d{4}-\d{2}-\d{2})/.exec(rawVal);
        if (dateMatch?.[1] !== undefined) {
          publishedAt = dateMatch[1];
        }
      } else if (
        (key === 'excerpt' || key === 'description' || key === 'summary') &&
        rawVal !== ''
      ) {
        excerpt = stripQuotes(rawVal).slice(0, 280);
      } else if (key === 'featured') {
        featured = rawVal.toLowerCase() === 'true';
      }
    }
  }

  // Extract leading # H1 title if title wasn't specified in frontmatter.
  const h1Match = /^\s*#\s+(.+?)\s*\n+([\s\S]*)$/.exec(body);
  if (h1Match !== null) {
    title ??= (h1Match[1] ?? '').trim().slice(0, 120);
    body = h1Match[2] ?? '';
  }

  if (title === undefined && filename !== '') {
    title = filename
      .replace(/\.(md|markdown|txt)$/i, '')
      .trim()
      .slice(0, 120);
  }

  return {
    ...(title !== undefined && title !== '' ? { title } : {}),
    ...(slug !== undefined ? { slug } : {}),
    ...(category !== undefined && category !== '' ? { category } : {}),
    ...(tags !== undefined && tags.length > 0 ? { tags } : {}),
    ...(publishedAt !== undefined ? { publishedAt } : {}),
    ...(excerpt !== undefined && excerpt !== '' ? { excerpt } : {}),
    ...(featured !== undefined ? { featured } : {}),
    body: body.trim(),
  };
}

export function serializeArticleToMarkdownFile(input: {
  readonly title: string;
  readonly slug: string;
  readonly category: string;
  readonly tags: readonly string[];
  readonly publishedAt: string;
  readonly excerpt: string;
  readonly featured: boolean;
  readonly body: string;
}): string {
  const escapeYaml = (str: string): string => JSON.stringify(str);
  const frontmatter = [
    '---',
    `title: ${escapeYaml(input.title)}`,
    `slug: ${escapeYaml(input.slug)}`,
    `date: ${input.publishedAt}`,
    `category: ${escapeYaml(input.category)}`,
    `tags: [${input.tags.map((t) => escapeYaml(t)).join(', ')}]`,
    `featured: ${String(input.featured)}`,
    `excerpt: ${escapeYaml(input.excerpt)}`,
    '---',
    '',
  ].join('\n');

  return `${frontmatter}${input.body.trim()}\n`;
}
