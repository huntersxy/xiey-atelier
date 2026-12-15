import { type ProjectItem, type ProjectStatus } from '@xiey/shared';
import { type ReactElement, useMemo, useState } from 'react';
import { CornerMarks } from '@/components/PencilDecor';
import { SectionHeader } from '@/features/home/SectionHeader';

interface ProjectsSectionProps {
  readonly subtitle: string;
  readonly projects: readonly ProjectItem[];
}

type FilterStatus = 'all' | ProjectStatus;

const STATUS_META: Readonly<
  Record<ProjectStatus, { readonly label: string; readonly textClass: string }>
> = {
  active: {
    label: '进行中',
    textClass: 'text-[#047857] dark:text-[#34d399]',
  },
  shipped: {
    label: '已发布',
    textClass: 'text-[#0e7490] dark:text-[#38e8ff]',
  },
  experiment: {
    label: '实验中',
    textClass: 'text-[#be185d] dark:text-[#f472b6]',
  },
};

const FILTER_OPTIONS: readonly { readonly value: FilterStatus; readonly label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '进行中' },
  { value: 'shipped', label: '已发布' },
  { value: 'experiment', label: '实验' },
];

export function ProjectsSection({ subtitle, projects }: ProjectsSectionProps): ReactElement {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');

  const visibleProjects = useMemo(() => {
    if (statusFilter === 'all') {
      return projects;
    }
    return projects.filter((project) => project.status === statusFilter);
  }, [projects, statusFilter]);

  return (
    <section id="projects" className="scroll-mt-24 space-y-7">
      <SectionHeader
        index="03"
        jpTag="計画 · PROJECTS"
        title="项目集"
        subtitle={subtitle}
        count={visibleProjects.length}
        tone="mint"
        actions={
          <>
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setStatusFilter(option.value);
                }}
                className={
                  statusFilter === option.value
                    ? 'geek-btn whitespace-nowrap border border-[#10b981] bg-[#10b981] px-3 py-1 font-mono text-xs font-semibold text-white shadow-[2px_2px_0_0_rgba(124,77,255,0.4)] dark:border-[#34d399] dark:bg-[#059669] dark:text-white'
                    : 'geek-btn whitespace-nowrap border border-[#7c4dff]/25 bg-white/90 px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_rgba(124,77,255,0.12)] hover:border-[#10b981] hover:text-[#047857] dark:border-[#a78bfa]/25 dark:bg-[#14162c]/90 dark:text-slate-300 dark:hover:border-[#34d399] dark:hover:text-[#34d399]'
                }
              >
                {option.label}
              </button>
            ))}
          </>
        }
      />

      {visibleProjects.length === 0 ? (
        <div className="geek-panel p-6">
          <p className="font-mono text-xs text-[#047857] dark:text-[#34d399]">暂无项目</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            暂无项目记录，前往后台管理面板添加你的项目集。
          </p>
        </div>
      ) : (
        <div key={statusFilter} className="grid gap-6 md:grid-cols-2 2xl:grid-cols-4">
          {visibleProjects.map((project, idx) => {
            const statusMeta = STATUS_META[project.status];
            return (
              <article
                key={project.id}
                style={{ animationDelay: `${String(idx * 70)}ms` }}
                className="geek-card holo-sheen hud-corners animate-item-pop group relative flex flex-col justify-between p-6"
              >
                <CornerMarks />

                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-[#7c4dff] dark:text-[#38e8ff]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{project.year}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${statusMeta.textClass}`}>
                          {statusMeta.label}
                        </span>
                      </div>
                      <h3 className="font-display mt-1.5 text-lg font-bold text-[#1a1830] transition-colors group-hover:text-[#7c4dff] dark:text-[#f8f9ff] dark:group-hover:text-[#38e8ff]">
                        {project.name}
                      </h3>
                      <p className="mt-0.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                        {project.tagline}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {project.description}
                  </p>

                  <ul className="space-y-1.5 border-t border-dashed border-[#7c4dff]/20 pt-3 text-xs text-slate-600 dark:border-[#a78bfa]/20 dark:text-slate-300">
                    {project.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-baseline gap-2">
                        <span
                          aria-hidden="true"
                          className="font-mono text-[10px] text-[#06b6d4] dark:text-[#38e8ff]"
                        >
                          ✦
                        </span>
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#7c4dff]/15 pt-4 dark:border-[#a78bfa]/15">
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {project.techStack.join(' · ')}
                  </p>

                  <div className="flex items-center gap-3 font-mono text-xs font-semibold">
                    {project.repoUrl !== undefined ? (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-600 underline decoration-[#7c4dff]/40 underline-offset-4 transition-colors hover:text-[#5b21b6] dark:text-slate-300 dark:hover:text-[#c4b5fd]"
                      >
                        源码 ↗
                      </a>
                    ) : null}
                    {project.liveUrl !== undefined ? (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#0e7490] underline decoration-[#06b6d4]/50 underline-offset-4 transition-colors hover:text-[#ec4899] dark:text-[#38e8ff] dark:hover:text-[#f472b6]"
                      >
                        预览 ↗
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
