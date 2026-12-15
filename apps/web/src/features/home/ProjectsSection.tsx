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
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  shipped: {
    label: '已发布',
    textClass: 'text-sky-700 dark:text-sky-400',
  },
  experiment: {
    label: '实验中',
    textClass: 'text-[#5b5bd6] dark:text-[#a5b4fc]',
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
                    ? 'geek-btn whitespace-nowrap border border-[#11131a] bg-[#11131a] px-3 py-1 font-mono text-xs font-medium text-white dark:border-slate-200/20 dark:bg-[#eceef4] dark:text-[#0a0c12]'
                    : 'geek-btn whitespace-nowrap border border-slate-900/10 bg-white/80 px-3 py-1 font-mono text-xs text-slate-600 hover:border-[#5b5bd6]/45 hover:text-[#11131a] dark:border-slate-400/16 dark:bg-[#141724]/80 dark:text-slate-400 dark:hover:border-[#818cf8]/45 dark:hover:text-[#eceef4]'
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
          <p className="font-mono text-xs text-[#5b5bd6] dark:text-[#818cf8]">暂无项目</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            暂无项目记录，前往后台管理面板添加你的项目集。
          </p>
        </div>
      ) : (
        <div key={statusFilter} className="grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
          {visibleProjects.map((project, idx) => {
            const statusMeta = STATUS_META[project.status];
            return (
              <article
                key={project.id}
                style={{ animationDelay: `${String(idx * 60)}ms` }}
                className="geek-card holo-sheen hud-corners animate-item-pop group relative flex flex-col justify-between p-6"
              >
                <CornerMarks />

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-xs text-slate-400 dark:text-slate-500">
                      <span className="font-semibold text-[#5b5bd6] dark:text-[#818cf8]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">/</span>
                      <span className="tabular-nums">{project.year}</span>
                      <span aria-hidden="true">/</span>
                      <span className={`font-medium ${statusMeta.textClass}`}>
                        {statusMeta.label}
                      </span>
                    </div>
                    <h3 className="font-display mt-2 text-lg font-semibold text-[#11131a] transition-colors group-hover:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover:text-[#a5b4fc]">
                      {project.name}
                    </h3>
                    <p className="mt-0.5 text-sm font-medium text-slate-600 dark:text-slate-300">
                      {project.tagline}
                    </p>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {project.description}
                  </p>

                  <ul className="space-y-1.5 border-t border-slate-900/[0.07] pt-3 text-xs text-slate-600 dark:border-slate-400/[0.1] dark:text-slate-400">
                    {project.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-baseline gap-2">
                        <span
                          aria-hidden="true"
                          className="font-mono text-[10px] text-[#5b5bd6]/75 dark:text-[#818cf8]/80"
                        >
                          —
                        </span>
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/[0.07] pt-4 dark:border-slate-400/[0.1]">
                  <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
                    {project.techStack.join(' · ')}
                  </p>

                  <div className="flex items-center gap-3 font-mono text-xs font-medium">
                    {project.repoUrl !== undefined ? (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:border-[#5b5bd6] hover:text-[#5b5bd6] dark:text-slate-300 dark:decoration-slate-600 dark:hover:text-[#a5b4fc]"
                      >
                        源码 ↗
                      </a>
                    ) : null}
                    {project.liveUrl !== undefined ? (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#5b5bd6] underline decoration-[#5b5bd6]/35 underline-offset-4 transition-colors hover:text-[#11131a] dark:text-[#a5b4fc] dark:decoration-[#818cf8]/40 dark:hover:text-white"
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
