import { describe, expect, it } from 'bun:test';
import {
  estimateReadingMinutes,
  extractExcerptFromMarkdown,
  generateSlugFromTitle,
  markdownToSections,
  parseMarkdownFileWithFrontmatter,
  sectionsToMarkdown,
} from '../src/index.ts';

describe('@xiey/shared articleMarkdown helpers', () => {
  it('round-trips structured sections to unified Markdown and preserves existing section IDs', () => {
    const existing = [
      { id: 'section-1', heading: '正文', paragraphs: ['第一段内容', '第二段内容'] },
      { id: '3-mod', heading: '1. 需要非房主的日志', paragraphs: ['日志说明'] },
    ];

    const md = sectionsToMarkdown(existing);
    expect(md).toContain('## 正文');
    expect(md).toContain('## 1. 需要非房主的日志');

    const reparsed = markdownToSections(md, existing);
    expect(reparsed).toEqual(existing);
  });

  it('keeps blank lines inside fenced code blocks together and auto-wraps headingless prose', () => {
    const md = [
      '先写一段引言，没有二级标题。',
      '',
      '```ts',
      'const a = 1;',
      '',
      'const b = 2;',
      '```',
      '',
      '## 后续章节',
      '',
      '正文段落。',
    ].join('\n');

    const sections = markdownToSections(md);
    expect(sections).toHaveLength(2);
    expect(sections[0]?.id).toBe('intro');
    expect(sections[0]?.heading).toBe('正文');
    expect(sections[0]?.paragraphs).toHaveLength(2);
    expect(sections[0]?.paragraphs[1]).toContain('const a = 1;\n\nconst b = 2;');
    expect(sections[1]?.heading).toBe('后续章节');
    expect(sections[1]?.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  });

  it('parses YAML frontmatter, estimates reading minutes, and generates valid slugs and excerpts', () => {
    const raw = [
      '---',
      'title: "文明 VI 联机排障记录"',
      'date: 2026-12-02',
      'category: "工程实践"',
      'tags: [文明6, Go, 联机排障]',
      'featured: true',
      '---',
      '',
      '## 起因',
      '',
      '在我开发这个软件之前，我也只是一个普通玩家，经常遇到 **50 回合必重载** 的问题。',
    ].join('\n');

    const imported = parseMarkdownFileWithFrontmatter(raw, 'civ6.md');
    expect(imported.title).toBe('文明 VI 联机排障记录');
    expect(imported.publishedAt).toBe('2026-12-02');
    expect(imported.category).toBe('工程实践');
    expect(imported.tags).toEqual(['文明6', 'Go', '联机排障']);
    expect(imported.featured).toBe(true);

    const excerpt = extractExcerptFromMarkdown(imported.body, 80);
    expect(excerpt).toContain('50 回合必重载');
    expect(excerpt).not.toContain('**');

    const slug = generateSlugFromTitle('文明 VI 联机排障记录', '2026-12-02');
    expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(estimateReadingMinutes(imported.body)).toBeGreaterThanOrEqual(1);
  });
});
