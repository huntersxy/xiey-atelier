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
  Record<
    ProjectStatus,
    { readonly label: string; readonly badgeClass: string; readonly pulse: boolean }
  >
> = {
  active: {
    label: '进行中',
    badgeClass:
      'border-[#59b285]/60 bg-[#eaf7f0] text-[#28754f] dark:border-[#59b285]/45 dark:bg-[#59b285]/15 dark:text-[#7ed3a6]',
    pulse: true,
  },
  shipped: {
    label: '已发布',
    badgeClass:
      'border-[#55a9dc]/60 bg-[#eaf6fd] text-[#236996] dark:border-[#55a9dc]/45 dark:bg-[#55a9dc]/15 dark:text-[#84c8f0]',
    pulse: false,
  },
  experiment: {
    label: '实验',
    badgeClass:
      'border-[#df9f3d]/60 bg-[#fdf5e6] text-[#946218] dark:border-[#df9f3d]/45 dark:bg-[#df9f3d]/15 dark:text-[#efc173]',
    pulse: false,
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
        jpTag="計画 // PROJECTS"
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
                    ? 'geek-btn border border-slate-900 bg-slate-900 px-3 py-1 font-mono text-xs font-medium text-white shadow-[2px_2px_0_0_#cbd5e1] dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[2px_2px_0_0_#070a0f]'
                    : 'geek-btn border border-slate-300 bg-white px-3 py-1 font-mono text-xs text-slate-600 shadow-[2px_2px_0_0_#e5e9f0] hover:border-slate-800 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:shadow-[2px_2px_0_0_#070a0f] dark:hover:border-slate-400 dark:hover:text-slate-100'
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
          <p className="font-mono text-xs text-slate-400 dark:text-slate-500">EMPTY // PROJECTS</p>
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
                className="geek-card hud-corners animate-item-pop group relative flex flex-col justify-between p-6"
              >
                <CornerMarks />

                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 font-mono text-[10px] tracking-widest text-slate-400 dark:text-slate-500">
                        <span>PRJ.{String(idx + 1).padStart(2, '0')}</span>
                        <span>//</span>
                        <span className="tabular-nums">REV.{project.year}</span>
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-slate-900 transition-colors group-hover:text-[#28754f] dark:text-slate-100 dark:group-hover:text-[#7ed3a6]">
                        {project.name}
                      </h3>
                      <p className="mt-0.5 text-sm font-medium text-slate-700 dark:text-slate-300">
                        {project.tagline}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 border px-2.5 py-0.5 font-mono text-[11px] font-medium ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.pulse ? (
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#59b285] opacity-75" />
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#28754f] dark:bg-[#7ed3a6]" />
                        </span>
                      ) : null}
                      <span>{statusMeta.label}</span>
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {project.description}
                  </p>

                  <ul className="space-y-1.5 border-l-2 border-slate-200 pl-3 text-xs text-slate-600 transition-colors group-hover:border-[#59b285] dark:border-slate-700 dark:text-slate-300">
                    {project.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <div className="flex flex-wrap gap-1.5">
                    {project.techStack.map((tech) => (
                      <span
                        key={tech}
                        className="border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-600 transition-transform duration-200 hover:-translate-y-0.5 hover:border-slate-400 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-slate-500"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 font-mono text-xs">
                    {project.repoUrl !== undefined ? (
                      <a
                        href={project.repoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-500 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-950 hover:decoration-slate-900 dark:text-slate-400 dark:decoration-slate-600 dark:hover:text-slate-100 dark:hover:decoration-slate-300"
                      >
                        源码 ↗
                      </a>
                    ) : null}
                    {project.liveUrl !== undefined ? (
                      <a
                        href={project.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-[#28754f] underline decoration-[#59b285]/60 underline-offset-4 transition-colors hover:text-slate-950 dark:text-[#7ed3a6] dark:hover:text-slate-100"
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
