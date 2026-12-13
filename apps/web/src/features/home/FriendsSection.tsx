import { type FriendLink, type SiteProfile } from '@xiey/shared';
import type { ReactElement } from 'react';
import { SectionHeader } from '@/features/home/SectionHeader';

interface FriendsSectionProps {
  readonly friends: readonly FriendLink[];
  readonly profile: SiteProfile;
}

const DEFAULT_AVATAR_STYLE = 'border-[#ea7c9c] bg-[#fdecf1] text-[#a53b5d]';

const AVATAR_STYLES: readonly string[] = [
  DEFAULT_AVATAR_STYLE,
  'border-[#55a9dc] bg-[#eaf6fd] text-[#1f628e]',
  'border-[#59b285] bg-[#eaf7f0] text-[#246b48]',
  'border-[#df9f3d] bg-[#fdf5e6] text-[#8a5b15]',
];

export function FriendsSection({ friends, profile }: FriendsSectionProps): ReactElement {
  return (
    <section id="friends" className="scroll-mt-24 space-y-7">
      <SectionHeader
        index="04"
        jpTag="隣人 // FRIENDS"
        title="友情链接"
        subtitle="互联网角落里的邻居们：写代码、做设计、拍胶片与认真记录生活的朋友站点。"
        count={friends.length}
        tone="amber"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {friends.map((friend, idx) => {
          const avatarStyle = AVATAR_STYLES[idx % AVATAR_STYLES.length] ?? DEFAULT_AVATAR_STYLE;
          return (
            <a
              key={friend.id}
              href={friend.url}
              target="_blank"
              rel="noreferrer"
              className="geek-card group flex flex-col justify-between p-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-bold shadow-[2px_2px_0_0_#e5e9f0] ${avatarStyle}`}
                    >
                      {friend.initials}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 group-hover:text-[#946218]">
                        {friend.name}
                      </h3>
                      <p className="font-mono text-xs text-slate-400">{friend.handle}</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-slate-900">
                    ↗
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-600">{friend.bio}</p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                {friend.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] text-slate-500"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </a>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-5 border border-dashed border-slate-400/80 bg-white/90 p-5 shadow-[4px_4px_0_0_#e5e9f0] sm:flex-row sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="h-24 w-24 shrink-0 overflow-hidden">
            <img
              src="/art/cat-terminal.jpg"
              alt="二次元彩铅极客猫"
              className="sketch-blend h-full w-full scale-150 object-contain"
            />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              <span className="pencil-mark-amber px-1">想交换友情链接？</span>
            </p>
            <p className="text-xs leading-relaxed text-slate-600">
              欢迎发邮件附带你的站点名称、简介与链接。本站信息：
              <span className="font-mono text-slate-800"> {profile.siteName}</span> · {profile.role}
            </p>
          </div>
        </div>
        <a
          href={`mailto:${profile.email}?subject=${encodeURIComponent('友链交换申请')}`}
          className="inline-flex shrink-0 items-center justify-center border border-slate-800 bg-white px-4 py-2 font-mono text-xs font-medium text-slate-900 shadow-[3px_3px_0_0_#cbd5e1] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-slate-900 hover:text-white"
        >
          {profile.email}
        </a>
      </div>
    </section>
  );
}
