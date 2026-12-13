import { type FriendLink, type SiteProfile } from '@xiey/shared';
import type { ReactElement } from 'react';
import { SectionHeader } from '@/features/home/SectionHeader';

interface FriendsSectionProps {
  readonly friends: readonly FriendLink[];
  readonly profile: SiteProfile;
}

export function FriendsSection({ friends, profile }: FriendsSectionProps): ReactElement {
  return (
    <section id="friends" className="scroll-mt-24 space-y-8">
      <SectionHeader
        index="04"
        title="友情链接"
        subtitle="互联网角落里的邻居们：写代码、做设计、拍胶片与认真记录生活的朋友站点。"
        count={friends.length}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {friends.map((friend) => (
          <a
            key={friend.id}
            href={friend.url}
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col justify-between rounded-xl border border-zinc-800/90 bg-zinc-900/35 p-5 transition-colors hover:border-zinc-700 hover:bg-zinc-900/70"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-700/80 bg-zinc-950 font-mono text-xs font-semibold text-zinc-200 transition-colors group-hover:border-amber-400/50 group-hover:text-amber-200">
                    {friend.initials}
                  </span>
                  <div>
                    <h3 className="text-sm font-medium text-zinc-100 group-hover:text-white">
                      {friend.name}
                    </h3>
                    <p className="font-mono text-xs text-zinc-500">{friend.handle}</p>
                  </div>
                </div>
                <span className="font-mono text-xs text-zinc-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-zinc-200">
                  ↗
                </span>
              </div>

              <p className="text-xs leading-relaxed text-zinc-400">{friend.bio}</p>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {friend.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-zinc-950/90 px-2 py-0.5 font-mono text-[11px] text-zinc-500 ring-1 ring-zinc-800/80"
                >
                  {tag}
                </span>
              ))}
            </div>
          </a>
        ))}
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-zinc-200">想交换友情链接？</p>
          <p className="text-xs text-zinc-400">
            欢迎邮件联系，附带你的站点名称、简介与链接即可。本站信息：
            <span className="font-mono text-zinc-300"> {profile.siteName}</span> · {profile.role}
          </p>
        </div>
        <a
          href={`mailto:${profile.email}?subject=${encodeURIComponent('友链交换申请')}`}
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 font-mono text-xs text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
        >
          {profile.email}
        </a>
      </div>
    </section>
  );
}
