import { type ReactElement, type SyntheticEvent, useState } from 'react';
import { CornerMarks, WashiTape } from '@/components/PencilDecor';
import { adminApi } from './adminApi';

interface AdminLoginCardProps {
  readonly onSuccess: (token: string) => void | Promise<void>;
}

export function AdminLoginCard({ onSuccess }: AdminLoginCardProps): ReactElement {
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (password.trim() === '') {
      setError('请输入管理员密码');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await adminApi.login(password);
      await onSuccess(res.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '登录失败');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <section className="geek-panel hud-corners relative p-7">
        <CornerMarks />
        <WashiTape tone="pink" className="absolute -top-2.5 left-8 -rotate-2" />

        <p className="font-mono text-xs tracking-widest text-[#b54569] dark:text-[#f29bb5]">
          ADMIN // AUTH
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">后台管理登录</h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          输入服务端配置的管理员密码（默认开发环境密码可在{' '}
          <code className="border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
            ADMIN_PASSWORD
          </code>{' '}
          中设置）。
        </p>

        <form
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              ADMIN PASSWORD
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
              }}
              placeholder="输入管理员密码..."
              className="mt-1.5 w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 dark:border-slate-700 dark:bg-[#0f141d] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-400"
              autoFocus
            />
          </div>

          {error !== null ? (
            <p className="border border-[#ea7c9c]/60 bg-[#fdecf1] px-3 py-2 font-mono text-xs text-[#a53b5d] dark:border-[#ea7c9c]/50 dark:bg-[#ea7c9c]/15 dark:text-[#f29bb5]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="geek-btn w-full border border-slate-900 bg-slate-900 px-4 py-2.5 font-mono text-xs font-medium text-white shadow-[3px_3px_0_0_#cbd5e1] hover:bg-slate-800 disabled:opacity-60 dark:border-slate-200 dark:bg-slate-100 dark:text-slate-950 dark:shadow-[3px_3px_0_0_#090d14] dark:hover:bg-white"
          >
            {submitting ? '验证中...' : '解锁后台面板 →'}
          </button>
        </form>
      </section>
    </div>
  );
}
