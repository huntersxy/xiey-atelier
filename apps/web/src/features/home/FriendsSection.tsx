import { type FriendLink, type SiteProfile } from '@xiey/shared';
import type { ReactElement } from 'react';
import { SectionHeader } from '@/features/home/SectionHeader';
import { resolveMediaUrl } from '@/lib/api';

interface FriendsSectionProps {
  readonly subtitle: string;
  readonly friends: readonly FriendLink[];
  readonly profile: SiteProfile;
}

const DEFAULT_AVATAR_STYLE =
  'border-[#ec4899]/60 bg-[#fdf2f8] text-[#be185d] dark:border-[#f472b6]/60 dark:bg-[#ec4899]/20 dark:text-[#f9a8d4]';

const AVATAR_STYLES: readonly string[] = [
  DEFAULT_AVATAR_STYLE,
  'border-[#06b6d4]/60 bg-[#ecfeff] text-[#0e7490] dark:border-[#38e8ff]/60 dark:bg-[#06b6d4]/20 dark:text-[#67e8f9]',
  'border-[#7c4dff]/60 bg-[#f5f3ff] text-[#5b21b6] dark:border-[#a78bfa]/60 dark:bg-[#7c4dff]/20 dark:text-[#ddd6fe]',
  'border-[#10b981]/60 bg-[#ecfdf5] text-[#047857] dark:border-[#34d399]/60 dark:bg-[#10b981]/20 dark:text-[#6ee7b7]',
];

export function FriendsSection({ subtitle, friends, profile }: FriendsSectionProps): ReactElement {
  return (
    <section id="friends" className="scroll-mt-24 space-y-7">
      <SectionHeader
        index="04"
        jpTag="隣人 · FRIENDS"
        title="友情链接"
        subtitle={subtitle}
        count={friends.length}
        tone="amber"
      />

      {friends.length === 0 ? (
        <div className="geek-panel p-6">
          <p className="font-mono text-xs text-[#5b21b6] dark:text-[#c4b5fd]">暂无友链</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            暂无友情链接，可在后台管理面板中添加邻居站点。
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {friends.map((friend, idx) => {
            const avatarStyle = AVATAR_STYLES[idx % AVATAR_STYLES.length] ?? DEFAULT_AVATAR_STYLE;
            return (
              <a
                key={friend.id}
                href={friend.url}
                target="_blank"
                rel="noreferrer"
                style={{ animationDelay: `${String(idx * 55)}ms` }}
                className="geek-card holo-sheen animate-item-pop group flex flex-col justify-between p-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold shadow-[2px_2px_0_0_rgba(124,77,255,0.2)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-12 group-hover:scale-110 dark:shadow-[2px_2px_0_0_rgba(56,232,255,0.2)] ${avatarStyle}`}
                      >
                        {friend.initials}
                      </span>
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#1a1830] transition-colors group-hover:text-[#7c4dff] dark:text-[#f8f9ff] dark:group-hover:text-[#38e8ff]">
                          {friend.name}
                        </h3>
                        <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {friend.handle}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#7c4dff] transition-transform duration-200 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[#ec4899] dark:text-[#38e8ff] dark:group-hover:text-[#f472b6]">
                      ↗
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {friend.bio}
                  </p>
                </div>

                <p className="mt-4 border-t border-[#7c4dff]/15 pt-3 font-mono text-[11px] text-slate-500 dark:border-[#a78bfa]/15 dark:text-slate-400">
                  {friend.tags.join(' · ')}
                </p>
              </a>
            );
          })}
        </div>
      )}

      <div className="geek-panel holo-sheen group flex flex-col items-center gap-5 p-5 transition-colors hover:border-[#ec4899]/50 sm:flex-row sm:justify-between dark:hover:border-[#f472b6]/50">
        <div className="flex items-center gap-4">
          {profile.display.friendsImageUrl !== '' ? (
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#7c4dff]/30 bg-white/60 p-1 shadow-[0_12px_26px_-12px_rgba(124,77,255,0.35)] backdrop-blur-md dark:border-[#38e8ff]/35 dark:bg-[#141730]/75 dark:shadow-[0_12px_26px_-12px_rgba(56,232,255,0.28)]">
              <span
                aria-hidden="true"
                className="animate-zzz-1 pointer-events-none absolute right-2 top-1 z-10 font-mono text-[11px] font-bold text-[#06b6d4] dark:text-[#38e8ff]"
              >
                z
              </span>
              <span
                aria-hidden="true"
                className="animate-zzz-2 pointer-events-none absolute right-0.5 top-0 z-10 font-mono text-xs font-bold text-[#ec4899] dark:text-[#f472b6]"
              >
                Z
              </span>
              <img
                src={resolveMediaUrl(profile.display.friendsImageUrl)}
                alt={profile.siteName}
                referrerPolicy="no-referrer"
                className="animate-cat-breathe h-full w-full rounded-lg object-cover"
              />
            </div>
          ) : null}
          <div className="space-y-1.5">
            <p className="font-display text-base font-bold text-[#1a1830] dark:text-[#f8f9ff]">
              <span className="pencil-mark-amber px-1">想交换友情链接？</span>
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              欢迎发邮件附带你的站点名称、简介与链接。本站信息：
              <span className="font-mono font-semibold text-[#5b21b6] dark:text-[#c4b5fd]">
                {' '}
                {profile.siteName}
              </span>{' '}
              · {profile.role}
            </p>
          </div>
        </div>
        <a
          href={`mailto:${profile.email}?subject=${encodeURIComponent('友链交换申请')}`}
          className="geek-btn inline-flex shrink-0 items-center justify-center whitespace-nowrap border border-[#7c4dff] bg-[#7c4dff] px-4 py-2 font-mono text-xs font-semibold text-white shadow-[3px_3px_0_0_rgba(6,182,212,0.45)] hover:bg-[#6d28d9] dark:border-[#38e8ff] dark:bg-[#7c4dff] dark:text-white dark:shadow-[3px_3px_0_0_rgba(56,232,255,0.45)] dark:hover:bg-[#8b5cf6]"
        >
          {profile.email}
        </a>
      </div>
    </section>
  );
}
