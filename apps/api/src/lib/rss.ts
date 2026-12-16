import type { ArticleRecord, GalleryItem, ProjectItem, RssQuery } from '@xiey/shared';
import type { RssFeedSnapshot } from '../db/repository.ts';

export interface BuildRssFeedOptions {
  readonly snapshot: RssFeedSnapshot;
  readonly query: RssQuery;
  readonly siteBaseUrl: string;
  readonly selfPath: string;
}

interface InternalRssEntry {
  readonly title: string;
  readonly link: string;
  readonly guid: string;
  readonly guidIsPermaLink: boolean;
  readonly pubDate: Date;
  readonly updatedAtMs: number;
  readonly author: string;
  readonly categories: readonly string[];
  readonly description: string;
  readonly contentHtml: string;
}

const DEFAULT_FALLBACK_SITE_URL = 'http://localhost:3000';

export function stripIllegalXmlChars(value: string): string {
  let result = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    const isValid =
      code === 0x09 ||
      code === 0x0a ||
      code === 0x0d ||
      (code >= 0x20 && code !== 0x7f && code !== 0xfffe && code !== 0xffff);
    if (isValid) {
      result += value.charAt(i);
    }
  }
  return result;
}

export function escapeXml(value: string): string {
  return stripIllegalXmlChars(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function wrapCdata(value: string): string {
  const safe = stripIllegalXmlChars(value).replaceAll(']]>', ']]]]><![CDATA[>');
  return `<![CDATA[${safe}]]>`;
}

export function resolveSiteBaseUrl(siteUrl: string | undefined, corsOrigin: string): string {
  const candidates: string[] = [];
  if (siteUrl !== undefined && siteUrl.trim() !== '') {
    candidates.push(siteUrl.trim());
  }
  for (const part of corsOrigin.split(',')) {
    const trimmed = part.trim();
    if (trimmed !== '') {
      candidates.push(trimmed);
    }
  }

  for (const candidate of candidates) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const pathname = parsed.pathname.replace(/\/+$/, '');
        return `${parsed.origin}${pathname}`;
      }
    } catch {
      /* Ignore malformed candidates and continue to fallback. */
    }
  }

  return DEFAULT_FALLBACK_SITE_URL;
}

export function resolveSafeAbsoluteUrl(raw: string, siteBaseUrl: string): string | null {
  const trimmed = raw.trim();
  if (trimmed === '') {
    return null;
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    try {
      const resolved = new URL(trimmed, `${siteBaseUrl}/`);
      if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
        return resolved.toString();
      }
    } catch {
      return null;
    }
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function parseTimestamp(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }
  return new Date(0);
}

function uniqueCategories(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    const trimmed = raw.trim();
    if (trimmed !== '' && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}

function renderInlineMarkdownToSafeHtml(text: string, siteBaseUrl: string): string {
  const tokenRegex =
    /`([^`\n]+)`|!\[([^\]\n]*)\]\(([^)\s]+)\)|\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+)\*\*/g;
  let output = '';
  let lastIndex = 0;

  for (const match of text.matchAll(tokenRegex)) {
    const matchIndex = match.index;
    if (matchIndex > lastIndex) {
      output += escapeXml(text.slice(lastIndex, matchIndex));
    }

    const codeText = match[1];
    const imageAlt = match[2];
    const imageUrl = match[3];
    const linkText = match[4];
    const linkUrl = match[5];
    const boldText = match[6];

    if (codeText !== undefined) {
      output += `<code>${escapeXml(codeText)}</code>`;
    } else if (imageAlt !== undefined && imageUrl !== undefined) {
      const safeImg = resolveSafeAbsoluteUrl(imageUrl, siteBaseUrl);
      if (safeImg !== null) {
        output += `<img src="${escapeXml(safeImg)}" alt="${escapeXml(imageAlt)}" />`;
      } else {
        output += escapeXml(imageAlt);
      }
    } else if (linkText !== undefined && linkUrl !== undefined) {
      const safeHref = resolveSafeAbsoluteUrl(linkUrl, siteBaseUrl);
      if (safeHref !== null) {
        output += `<a href="${escapeXml(safeHref)}">${escapeXml(linkText)}</a>`;
      } else {
        output += escapeXml(linkText);
      }
    } else if (boldText !== undefined) {
      output += `<strong>${escapeXml(boldText)}</strong>`;
    } else {
      output += escapeXml(match[0]);
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < text.length) {
    output += escapeXml(text.slice(lastIndex));
  }

  return output;
}

function renderMarkdownBlockToSafeHtml(block: string, siteBaseUrl: string): string {
  const trimmed = block.trim();
  if (trimmed === '') {
    return '';
  }

  if (trimmed.startsWith('```')) {
    const lines = trimmed.split('\n');
    const bodyLines = lines.slice(1);
    if (bodyLines[bodyLines.length - 1]?.trim() === '```') {
      bodyLines.pop();
    }
    return `<pre><code>${escapeXml(bodyLines.join('\n'))}</code></pre>`;
  }

  const lines = trimmed.split('\n');
  if (lines.every((line) => /^\s*>\s?/.test(line))) {
    const quoteBody = lines
      .map((line) => renderInlineMarkdownToSafeHtml(line.replace(/^\s*>\s?/, ''), siteBaseUrl))
      .join('<br />');
    return `<blockquote><p>${quoteBody}</p></blockquote>`;
  }

  if (lines.every((line) => /^\s*[-*+]\s+/.test(line))) {
    const items = lines
      .map(
        (line) =>
          `<li>${renderInlineMarkdownToSafeHtml(line.replace(/^\s*[-*+]\s+/, ''), siteBaseUrl)}</li>`,
      )
      .join('');
    return `<ul>${items}</ul>`;
  }

  if (lines.every((line) => /^\s*\d+\.\s+/.test(line))) {
    const items = lines
      .map(
        (line) =>
          `<li>${renderInlineMarkdownToSafeHtml(line.replace(/^\s*\d+\.\s+/, ''), siteBaseUrl)}</li>`,
      )
      .join('');
    return `<ol>${items}</ol>`;
  }

  const htmlLines = lines
    .map((line) => renderInlineMarkdownToSafeHtml(line, siteBaseUrl))
    .join('<br />');
  return `<p>${htmlLines}</p>`;
}

function renderArticleHtml(article: ArticleRecord, siteBaseUrl: string): string {
  const parts: string[] = [];
  for (const section of article.sections) {
    const heading = section.heading.trim();
    const shouldRenderHeading =
      !(article.sections.length === 1 && (heading === '' || heading === '正文')) && heading !== '';
    if (shouldRenderHeading) {
      parts.push(`<h2>${escapeXml(heading)}</h2>`);
    }
    for (const block of section.paragraphs) {
      const rendered = renderMarkdownBlockToSafeHtml(block, siteBaseUrl);
      if (rendered !== '') {
        parts.push(rendered);
      }
    }
  }
  return parts.join('\n');
}

function renderGalleryHtml(item: GalleryItem, siteBaseUrl: string): string {
  const parts: string[] = [];
  const safeImageUrl = resolveSafeAbsoluteUrl(item.imageUrl, siteBaseUrl);
  const alt = item.title.trim() !== '' ? item.title.trim() : '画廊影像';
  if (safeImageUrl !== null) {
    parts.push(`<p><img src="${escapeXml(safeImageUrl)}" alt="${escapeXml(alt)}" /></p>`);
  }
  if (item.caption.trim() !== '') {
    parts.push(`<p>${escapeXml(item.caption.trim())}</p>`);
  }
  const metaParts = [item.location.trim(), item.cameraNote.trim(), item.takenAt].filter(
    (part) => part !== '',
  );
  if (metaParts.length > 0) {
    parts.push(`<p>${escapeXml(metaParts.join(' · '))}</p>`);
  }
  return parts.join('\n');
}

function renderProjectHtml(project: ProjectItem, siteBaseUrl: string): string {
  const parts: string[] = [
    `<p><strong>${escapeXml(project.tagline)}</strong></p>`,
    `<p>${escapeXml(project.description)}</p>`,
  ];

  if (project.highlights.length > 0) {
    const items = project.highlights.map((item) => `<li>${escapeXml(item)}</li>`).join('');
    parts.push(`<ul>${items}</ul>`);
  }

  parts.push(`<p>Tech Stack: ${escapeXml(project.techStack.join(', '))}</p>`);

  const linkParts: string[] = [];
  const safeLive =
    project.liveUrl !== undefined ? resolveSafeAbsoluteUrl(project.liveUrl, siteBaseUrl) : null;
  if (safeLive !== null) {
    linkParts.push(`<a href="${escapeXml(safeLive)}">Live Demo</a>`);
  }
  const safeRepo =
    project.repoUrl !== undefined ? resolveSafeAbsoluteUrl(project.repoUrl, siteBaseUrl) : null;
  if (safeRepo !== null) {
    linkParts.push(`<a href="${escapeXml(safeRepo)}">Source Repository</a>`);
  }
  if (linkParts.length > 0) {
    parts.push(`<p>${linkParts.join(' · ')}</p>`);
  }

  return parts.join('\n');
}

function buildSelfFeedUrl(siteBaseUrl: string, selfPath: string, query: RssQuery): string {
  const normalizedPath = selfPath.startsWith('/') ? selfPath : `/${selfPath}`;
  const url = new URL(normalizedPath, `${siteBaseUrl}/`);
  if (query.type !== 'all') {
    url.searchParams.set('type', query.type);
  }
  if (query.tag !== undefined) {
    url.searchParams.set('tag', query.tag);
  }
  if (query.limit !== 50) {
    url.searchParams.set('limit', String(query.limit));
  }
  return url.toString();
}

export function buildRssFeedXml(options: BuildRssFeedOptions): string {
  const { snapshot, query, siteBaseUrl, selfPath } = options;
  const { profile } = snapshot;
  const authorValue = `${profile.email} (${profile.authorName})`;
  const entries: InternalRssEntry[] = [];

  if (query.type === 'all' || query.type === 'articles') {
    for (const record of snapshot.articles) {
      const article = record.item;
      if (query.tag !== undefined && !article.tags.includes(query.tag)) {
        continue;
      }
      const link = `${siteBaseUrl}/articles/${encodeURIComponent(article.slug)}`;
      const pubDate = parseTimestamp(article.publishedAt);
      const updatedAtMs = Math.max(pubDate.getTime(), parseTimestamp(record.updatedAt).getTime());
      entries.push({
        title: article.title,
        link,
        guid: link,
        guidIsPermaLink: true,
        pubDate,
        updatedAtMs,
        author: authorValue,
        categories: uniqueCategories([article.category, ...article.tags]),
        description: article.excerpt,
        contentHtml: renderArticleHtml(article, siteBaseUrl),
      });
    }
  }

  if (query.type === 'all' || query.type === 'gallery') {
    for (const record of snapshot.gallery) {
      const item = record.item;
      if (query.tag !== undefined && item.category !== query.tag) {
        continue;
      }
      const pubDate = parseTimestamp(item.takenAt);
      const updatedAtMs = Math.max(pubDate.getTime(), parseTimestamp(record.updatedAt).getTime());
      const galleryTitle =
        item.title.trim() !== '' ? item.title.trim() : `${item.category} · ${item.takenAt}`;
      const metaSummary = [item.location.trim(), item.cameraNote.trim()]
        .filter((part) => part !== '')
        .join(' · ');
      const description =
        item.caption.trim() !== ''
          ? metaSummary !== ''
            ? `${item.caption.trim()} (${metaSummary})`
            : item.caption.trim()
          : metaSummary !== ''
            ? metaSummary
            : galleryTitle;
      entries.push({
        title: `[画廊] ${galleryTitle}`,
        link: `${siteBaseUrl}/#gallery`,
        guid: `urn:xiey:gallery:${item.id}`,
        guidIsPermaLink: false,
        pubDate,
        updatedAtMs,
        author: authorValue,
        categories: uniqueCategories(['画廊', item.category]),
        description,
        contentHtml: renderGalleryHtml(item, siteBaseUrl),
      });
    }
  }

  if (query.type === 'all' || query.type === 'projects') {
    for (const record of snapshot.projects) {
      const project = record.item;
      if (query.tag !== undefined && !project.techStack.includes(query.tag)) {
        continue;
      }
      const fallbackYearDate = parseTimestamp(`${String(project.year)}-01-01`);
      const updatedDate = parseTimestamp(record.updatedAt);
      const createdDate = parseTimestamp(record.createdAt);
      const pubDate =
        updatedDate.getTime() > 0
          ? updatedDate
          : createdDate.getTime() > 0
            ? createdDate
            : fallbackYearDate;
      const projectLink =
        (project.liveUrl !== undefined
          ? resolveSafeAbsoluteUrl(project.liveUrl, siteBaseUrl)
          : null) ??
        (project.repoUrl !== undefined
          ? resolveSafeAbsoluteUrl(project.repoUrl, siteBaseUrl)
          : null) ??
        `${siteBaseUrl}/#projects`;
      entries.push({
        title: `[项目] ${project.name} — ${project.tagline}`,
        link: projectLink,
        guid: `urn:xiey:project:${project.id}`,
        guidIsPermaLink: false,
        pubDate,
        updatedAtMs: pubDate.getTime(),
        author: authorValue,
        categories: uniqueCategories(['项目', project.status, ...project.techStack]),
        description: `${project.tagline} — ${project.description}`,
        contentHtml: renderProjectHtml(project, siteBaseUrl),
      });
    }
  }

  entries.sort((a, b) => {
    const diff = b.pubDate.getTime() - a.pubDate.getTime();
    if (diff !== 0) {
      return diff;
    }
    const updatedDiff = b.updatedAtMs - a.updatedAtMs;
    if (updatedDiff !== 0) {
      return updatedDiff;
    }
    return a.guid.localeCompare(b.guid);
  });

  const limitedEntries = entries.slice(0, query.limit);

  let lastBuildMs = parseTimestamp(snapshot.profileUpdatedAt).getTime();
  for (const entry of limitedEntries) {
    if (entry.updatedAtMs > lastBuildMs) {
      lastBuildMs = entry.updatedAtMs;
    }
  }
  const lastBuildDate = new Date(lastBuildMs).toUTCString();

  const channelLink = `${siteBaseUrl}/`;
  const selfFeedUrl = buildSelfFeedUrl(siteBaseUrl, selfPath, query);
  const channelTitle =
    query.type === 'articles'
      ? `${profile.siteName} · 文章`
      : query.type === 'gallery'
        ? `${profile.siteName} · 画廊`
        : query.type === 'projects'
          ? `${profile.siteName} · 项目集`
          : profile.siteName;

  const logoUrl = resolveSafeAbsoluteUrl(profile.display.logoUrl, siteBaseUrl);

  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    '  <channel>',
    `    <title>${escapeXml(channelTitle)}</title>`,
    `    <link>${escapeXml(channelLink)}</link>`,
    `    <description>${escapeXml(profile.tagline)}</description>`,
    '    <language>zh-CN</language>',
    `    <managingEditor>${escapeXml(authorValue)}</managingEditor>`,
    `    <webMaster>${escapeXml(authorValue)}</webMaster>`,
    `    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>`,
    '    <generator>xiey-atelier</generator>',
    '    <ttl>60</ttl>',
    `    <atom:link href="${escapeXml(selfFeedUrl)}" rel="self" type="application/rss+xml" />`,
  ];

  if (logoUrl !== null) {
    lines.push(
      '    <image>',
      `      <url>${escapeXml(logoUrl)}</url>`,
      `      <title>${escapeXml(channelTitle)}</title>`,
      `      <link>${escapeXml(channelLink)}</link>`,
      '    </image>',
    );
  }

  for (const entry of limitedEntries) {
    lines.push(
      '    <item>',
      `      <title>${escapeXml(entry.title)}</title>`,
      `      <link>${escapeXml(entry.link)}</link>`,
      `      <guid isPermaLink="${entry.guidIsPermaLink ? 'true' : 'false'}">${escapeXml(entry.guid)}</guid>`,
      `      <pubDate>${escapeXml(entry.pubDate.toUTCString())}</pubDate>`,
      `      <author>${escapeXml(entry.author)}</author>`,
    );
    for (const category of entry.categories) {
      lines.push(`      <category>${escapeXml(category)}</category>`);
    }
    lines.push(
      `      <description>${escapeXml(entry.description)}</description>`,
      `      <content:encoded>${wrapCdata(entry.contentHtml)}</content:encoded>`,
      '    </item>',
    );
  }

  lines.push('  </channel>', '</rss>');
  return `${lines.join('\n')}\n`;
}
