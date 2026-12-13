import type { ReactElement } from 'react';
import { CornerMarks, PencilSparkle, WashiTape } from '@/components/PencilDecor';

interface NowItem {
  readonly badge: string;
  readonly badgeClass: string;
  readonly label: string;
  readonly detail: string;
}

const NOW_ITEMS: readonly NowItem[] = [
  {
    badge: 'BUILD',
    badgeClass: 'border-[#59b285]/60 bg-[#eaf7f0] text-[#28754f]',
    label: '正在打磨',
    detail: 'React + Hono 个人站点与强约束全栈骨架',
  },
  {
    badge: 'READ',
    badgeClass: 'border-[#ea7c9c]/60 bg-[#fdecf1] text-[#b54569]',
    label: '案头在读',
    detail: '《平面设计中的网格系统》与日本独立志排版集',
  },
  {
    badge: 'SOUND',
    badgeClass: 'border-[#55a9dc]/60 bg-[#eaf6fd] text-[#236996]',
    label: '循环歌单',
    detail: '深夜 Lo-fi 钢琴、环境雨声与复古 City Pop',
  },
  {
    badge: 'SNAP',
    badgeClass: 'border-[#df9f3d]/60 bg-[#fdf5e6] text-[#946218]',
    label: '灵感采集',
    detail: '冬日四点半的清水混凝土斜影与低饱和街角',
  },
];

// 14 columns x 4 rows of writing & sketching cadence levels (0..3)
const CADENCE_MATRIX: readonly (readonly number[])[] = [
  [0, 1, 2, 1, 0, 1, 3, 2, 1, 0, 2, 3, 2, 1],
  [1, 2, 1, 0, 2, 3, 2, 1, 2, 1, 1, 2, 3, 2],
  [0, 1, 3, 2, 1, 1, 0, 2, 3, 2, 1, 0, 2, 3],
  [1, 0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2],
];

const LEVEL_CLASSES: readonly string[] = [
  'border-slate-200 bg-slate-50',
  'border-[#f4b6c8] bg-[#fdecf1]',
  'border-[#8bc8ec] bg-[#dcf0fb]',
  'border-[#ea7c9c] bg-[#f6a5be]',
];

interface NotebookCompensationCardProps {
  readonly totalArticles: number;
  readonly visibleArticles: number;
}

export function NotebookCompensationCard({
  totalArticles,
  visibleArticles,
}: NotebookCompensationCardProps): ReactElement {
  return (
    <aside className="geek-panel hud-corners group relative flex flex-1 flex-col justify-between p-6">
      <CornerMarks />
      <WashiTape tone="mint" className="absolute -top-2.5 right-10 rotate-2" />
      <PencilSparkle tone="amber" className="absolute bottom-4 right-4 hidden sm:block" />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-slate-500">
            <span className="h-2 w-2 rounded-full bg-[#59b285]" />
            <span className="font-semibold text-slate-800">FIELD NOTES // 极客手账</span>
          </div>
          <span className="font-mono text-[10px] tracking-widest text-slate-400">
            DESK STATUS · 2026.12
          </span>
        </div>

        <div className="grid items-center gap-6 md:grid-cols-[1.25fr_0.85fr]">
          <div className="space-y-4">
            <ul className="space-y-2.5">
              {NOW_ITEMS.map((item) => (
                <li
                  key={item.badge}
                  className="flex items-baseline gap-2.5 text-xs leading-relaxed text-slate-600"
                >
                  <span
                    className={`w-14 shrink-0 border px-1.5 py-0.5 text-center font-mono text-[10px] font-semibold ${item.badgeClass}`}
                  >
                    {item.badge}
                  </span>
                  <span className="shrink-0 font-medium text-slate-800">{item.label}</span>
                  <span className="text-slate-500">{item.detail}</span>
                </li>
              ))}
            </ul>

            <div className="space-y-2 border-t border-slate-100 pt-3.5">
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>SKETCH &amp; WRITING CADENCE // 近期记录节拍</span>
                <span>14 WEEKS</span>
              </div>
              <div className="inline-grid grid-cols-14 gap-1.5" aria-hidden="true">
                {CADENCE_MATRIX.flatMap((row, rIdx) =>
                  row.map((level, cIdx) => {
                    const cellClass = LEVEL_CLASSES[level] ?? LEVEL_CLASSES[0] ?? '';
                    return (
                      <span
                        key={`${String(rIdx)}-${String(cIdx)}`}
                        className={`h-2.5 w-2.5 border transition-transform duration-150 hover:scale-125 ${cellClass}`}
                      />
                    );
                  }),
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <div className="w-full max-w-[240px] overflow-hidden border border-slate-200 bg-white p-2 shadow-[3px_3px_0_0_#e5e9f0] transition-transform duration-300 group-hover:-rotate-1">
              <img
                src="/art/notebook-doodle.jpg"
                alt="二次元彩铅手账与文具速写"
                className="sketch-blend aspect-[4/3] w-full object-cover"
              />
            </div>
            <p className="text-center font-mono text-[11px] text-slate-500">
              「把零散想法落在方格纸上，就会长出秩序。」
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-3 font-mono text-[10px] tracking-wider text-slate-400">
        <span>
          SHOWING {String(visibleArticles).padStart(2, '0')} /{' '}
          {String(totalArticles).padStart(2, '0')} ARTICLES
        </span>
        <span>CLICK ANY LOG TO OPEN STANDALONE READER →</span>
      </div>
    </aside>
  );
}
