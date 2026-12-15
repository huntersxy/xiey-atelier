import { type FriendLink, type SiteProfile } from '@xiey/shared';
import type { ReactElement } from 'react';
import { SectionHeader } from '@/features/home/SectionHeader';
import { resolveMediaUrl } from '@/lib/api';

interface FriendsSectionProps {
  readonly subtitle: string;
  readonly friends: readonly FriendLink[];
  readonly profile: SiteProfile;
}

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
          <p className="font-mono text-xs text-[#5b5bd6] dark:text-[#818cf8]">暂无友链</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            暂无友情链接，可在后台管理面板中添加邻居站点。
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {friends.map((friend, idx) => (
            <a
              key={friend.id}
              href={friend.url}
              target="_blank"
              rel="noreferrer"
              style={{ animationDelay: `${String(idx * 50)}ms` }}
              className="geek-card holo-sheen animate-item-pop group flex flex-col justify-between p-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-900/10 bg-slate-50 font-mono text-xs font-semibold text-[#5b5bd6] transition-colors group-hover:border-[#5b5bd6]/40 group-hover:bg-[#5b5bd6]/8 dark:border-slate-400/16 dark:bg-[#171b2b] dark:text-[#a5b4fc] dark:group-hover:border-[#818cf8]/45">
                      {friend.initials}
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-semibold text-[#11131a] transition-colors group-hover:text-[#5b5bd6] dark:text-[#f4f6fb] dark:group-hover:text-[#a5b4fc]">
                        {friend.name}
                      </h3>
                      <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
                        {friend.handle}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-slate-400 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#5b5bd6] dark:text-slate-500 dark:group-hover:text-[#a5b4fc]">
                    ↗
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {friend.bio}
                </p>
              </div>

              <p className="mt-4 border-t border-slate-900/[0.07] pt-3 font-mono text-[11px] text-slate-400 dark:border-slate-400/[0.1] dark:text-slate-500">
                {friend.tags.join(' · ')}
              </p>
            </a>
          ))}
        </div>
      )}

      <div className="geek-panel holo-sheen group flex flex-col items-center gap-5 p-5 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-4">
          {profile.display.friendsImageUrl !== '' ? (
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-900/10 bg-white/75 p-1 shadow-xs dark:border-slate-400/16 dark:bg-[#151828]">
              <img
                src={resolveMediaUrl(profile.display.friendsImageUrl)}
                alt={profile.siteName}
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-lg object-cover"
              />
            </div>
          ) : null}
          <div className="space-y-1">
            <p className="font-display text-base font-semibold text-[#11131a] dark:text-[#f4f6fb]">
              交换友情链接
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              欢迎发邮件附带你的站点名称、简介与链接。本站信息：
              <span className="font-mono font-medium text-[#11131a] dark:text-[#eceef4]">
                {' '}
                {profile.siteName}
              </span>{' '}
              · {profile.role}
            </p>
          </div>
        </div>
        <a
          href={`mailto:${profile.email}?subject=${encodeURIComponent('友链交换申请')}`}
          className="geek-btn inline-flex shrink-0 items-center justify-center whitespace-nowrap border border-[#11131a] bg-[#11131a] px-4 py-2 font-mono text-xs font-medium text-white hover:border-[#5b5bd6] hover:bg-[#5b5bd6] dark:border-slate-200/15 dark:bg-[#eceef4] dark:text-[#0a0c12] dark:hover:border-[#818cf8] dark:hover:bg-[#818cf8] dark:hover:text-white"
        >
          {profile.email}
        </a>
      </div>
    </section>
  );
}
