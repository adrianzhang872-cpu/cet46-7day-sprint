import React from 'react';
import {
  Sparkles,
  Sun,
  Moon,
  Volume2,
  ChevronRight,
  BookOpen,
} from 'lucide-react';
import { LEVEL_DATA } from '../data/vocab';

export default function LevelSelectView({
  state,
  onSelectLevel,
  onToggleTheme,
  onToggleAccent,
}) {
  const levels = [LEVEL_DATA.cet4, LEVEL_DATA.cet6];

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-between px-4 pb-8 pt-5">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-xs font-extrabold"
            style={{
              background: 'var(--accent-gold-soft)',
              color: 'var(--accent-gold)',
            }}
          >
            4/6
          </span>
          <span className="text-sm font-bold tracking-tight">
            四六级协同背单词
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleAccent}
            aria-label="切换美音或英音"
            className="glass-card flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95"
          >
            <Volume2
              className="h-3.5 w-3.5"
              style={{ color: 'var(--accent-gold)' }}
            />
            <span>{state.accent === 'US' ? '美音' : '英音'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="切换深浅色主题"
            className="glass-card flex h-8 w-8 items-center justify-center rounded-full transition active:scale-95"
          >
            {state.theme === 'dark' ? (
              <Sun className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
            ) : (
              <Moon className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
            )}
          </button>
        </div>
      </header>

      {/* Main Chooser */}
      <main className="my-auto py-6">
        <div className="mb-6 text-center">
          <div
            className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              background: 'var(--accent-gold-soft)',
              color: 'var(--accent-gold)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>选择你的 7 天冲刺词库</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            四六级 7 天冲刺
          </h1>
          <p
            className="mt-1.5 text-xs leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            四级与六级学习进度、错题本、打卡记录独立保存，随时自由切换
          </p>
        </div>

        <div className="space-y-4">
          {levels.map((lvl) => {
            const prog = state.progress[lvl.key] || {
              masteredIds: [],
              wrongIds: [],
            };
            const masteredCount = prog.masteredIds.length;
            const pct = Math.round((masteredCount / 350) * 100);
            const isCet6 = lvl.key === 'cet6';

            return (
              <button
                key={lvl.key}
                type="button"
                onClick={() => onSelectLevel(lvl.key)}
                className="glass-card-elevated w-full rounded-3xl p-5 text-left transition active:scale-[0.985]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className="flex h-13 w-13 shrink-0 flex-col items-center justify-center rounded-2xl text-base font-extrabold"
                      style={{
                        background: isCet6
                          ? 'var(--accent-gold-soft)'
                          : 'var(--accent-mint-soft)',
                        color: isCet6
                          ? 'var(--accent-gold)'
                          : 'var(--accent-mint)',
                      }}
                    >
                      <span>CET-{lvl.badge}</span>
                    </div>
                    <div>
                      <div className="text-lg font-extrabold tracking-tight">
                        {lvl.name}
                      </div>
                      <div
                        className="mt-0.5 text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {lvl.tagline}
                      </div>
                    </div>
                  </div>

                  <span
                    className="mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                    style={{
                      background: 'rgba(148, 163, 184, 0.14)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </div>

                <p
                  className="mt-3 text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {lvl.desc}
                </p>

                <div className="mt-4">
                  <div
                    className="h-2 w-full overflow-hidden rounded-full"
                    style={{ background: 'rgba(148, 163, 184, 0.16)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: isCet6
                          ? 'var(--accent-gold)'
                          : 'var(--accent-mint)',
                      }}
                    />
                  </div>
                  <div
                    className="mt-2 flex items-center justify-between text-xs"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <span>已掌握 {masteredCount} / 350 词</span>
                    <span>错题本 {prog.wrongIds.length} 词</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </main>

      <footer
        className="flex items-center justify-center gap-1.5 text-xs"
        style={{ color: 'var(--text-muted)' }}
      >
        <BookOpen className="h-3.5 w-3.5" />
        <span>添加到 iPhone 主屏幕即可全屏离线背词</span>
      </footer>
    </div>
  );
}
