import { type ProjectItem, type ProjectStatus } from '@xiey/shared';
import { type ReactElement, useMemo, useState } from 'react';
import { SectionHeader } from '@/features/home/SectionHeader';

interface ProjectsSectionProps {
  readonly projects: readonly ProjectItem[];
}

type FilterStatus = 'all' | ProjectStatus;

const STATUS_META: Readonly<
  Record<ProjectStatus, { readonly label: string; readonly badgeClass: string }>
> = {
  active: {
    label: '进行中',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  },
  shipped: {
    label: '已发布',
    badgeClass: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  },
  experiment: {
    label: '实验',
    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  },
};

const FILTER_OPTIONS: readonly { readonly value: FilterStatus; readonly label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'active', label: '进行中' },
  { value: 'shipped', label: '已发布' },
  { value: 'experiment', label: '实验' },
];

export function ProjectsSection({ projects }: ProjectsSectionProps): ReactElement {
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');

  const visibleProjects = useMemo(() => {
    if (statusFilter === 'all') {
      return projects;
    }
    return projects.filter((project) => project.status === statusFilter);
  }, [projects, statusFilter]);

  return (
    <section id="projects" className="scroll-mt-24 space-y-8">
      <SectionHeader
        index="03"
        title="项目集"
        subtitle="独立开发的 Web 应用、命令行效率工具与视觉实验原型。"
        count={visibleProjects.length}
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
                    ? 'rounded-full border border-zinc-200 bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-950 transition-colors'
                    : 'rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-xs text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100'
                }
              >
                {option.label}
              </button>
            ))}
          </>
        }
      />

      <div className="grid gap-5 md:grid-cols-2">
        {visibleProjects.map((project) => {
          const statusMeta = STATUS_META[project.status];
          return (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-800/90 bg-zinc-900/35 p-6 transition-colors hover:border-zinc-700 hover:bg-zinc-900/60"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-lg font-semibold text-zinc-100">{project.name}</h3>
                      <span className="font-mono text-xs tabular-nums text-zinc-500">
                        {project.year}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-300">{project.tagline}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-zinc-400">{project.description}</p>

                <ul className="space-y-1.5 text-xs text-zinc-400">
                  {project.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-zinc-500" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800/70 pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {project.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-zinc-400 ring-1 ring-zinc-800"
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
                      className="text-zinc-400 transition-colors hover:text-zinc-100"
                    >
                      源码 ↗
                    </a>
                  ) : null}
                  {project.liveUrl !== undefined ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-amber-300/90 transition-colors hover:text-amber-200"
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
    </section>
  );
}
