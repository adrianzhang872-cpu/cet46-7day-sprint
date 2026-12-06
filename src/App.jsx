import React, { useCallback, useEffect, useState } from 'react';
import LevelSelectView from './components/LevelSelectView';
import HomeView from './components/HomeView';
import StudyView from './components/StudyView';
import { LEVEL_DATA, getWordsForLevelDay } from './data/vocab';
import {
  getTodayKey,
  loadState,
  resetLevelProgress,
  saveState,
} from './utils/storage';
import { initSpeechUnlock } from './utils/speech';

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [session, setSession] = useState(null);

  useEffect(() => {
    return initSpeechUnlock();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        state.theme === 'dark' ? '#0B0F1A' : '#F5F6FA'
      );
    }
    saveState(state);
  }, [state]);

  const activeLevel = state.selectedLevel; // null | 'cet4' | 'cet6'
  const levelProgress = activeLevel ? state.progress[activeLevel] : null;

  const handleSelectLevel = useCallback((levelKey) => {
    setSession(null);
    setState((prev) => ({
      ...prev,
      selectedLevel: levelKey,
    }));
  }, []);

  const handleSwitchLevelScreen = useCallback(() => {
    setSession(null);
    setState((prev) => ({
      ...prev,
      selectedLevel: null,
    }));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleToggleAccent = useCallback(() => {
    setState((prev) => ({
      ...prev,
      accent: prev.accent === 'US' ? 'UK' : 'US',
    }));
  }, []);

  const handleMarkMastered = useCallback(
    (wordId) => {
      if (!activeLevel) return;
      setState((prev) => {
        const cur = prev.progress[activeLevel];
        const masteredSet = new Set(cur.masteredIds);
        masteredSet.add(wordId);
        const wrongIds = cur.wrongIds.filter((id) => id !== wordId);
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [activeLevel]: {
              ...cur,
              masteredIds: Array.from(masteredSet),
              wrongIds,
            },
          },
        };
      });
    },
    [activeLevel]
  );

  const handleMarkWrong = useCallback(
    (wordId) => {
      if (!activeLevel) return;
      setState((prev) => {
        const cur = prev.progress[activeLevel];
        const wrongSet = new Set(cur.wrongIds);
        wrongSet.add(wordId);
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [activeLevel]: {
              ...cur,
              wrongIds: Array.from(wrongSet),
            },
          },
        };
      });
    },
    [activeLevel]
  );

  const handleRecordCheckIn = useCallback(() => {
    if (!activeLevel) return;
    const today = getTodayKey();
    setState((prev) => {
      const cur = prev.progress[activeLevel];
      if (cur.checkIns.includes(today)) return prev;
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [activeLevel]: {
            ...cur,
            checkIns: [...cur.checkIns, today],
          },
        },
      };
    });
  }, [activeLevel]);

  const handleSaveDraft = useCallback(
    (sessionKey, draft) => {
      if (!activeLevel || !sessionKey) return;
      setState((prev) => {
        const cur = prev.progress[activeLevel];
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [activeLevel]: {
              ...cur,
              drafts: {
                ...(cur.drafts || {}),
                [sessionKey]: draft,
              },
            },
          },
        };
      });
    },
    [activeLevel]
  );

  const handleClearDraft = useCallback(
    (sessionKey) => {
      if (!activeLevel || !sessionKey) return;
      setState((prev) => {
        const cur = prev.progress[activeLevel];
        if (!cur.drafts || !(sessionKey in cur.drafts)) return prev;
        const nextDrafts = { ...cur.drafts };
        delete nextDrafts[sessionKey];
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [activeLevel]: {
              ...cur,
              drafts: nextDrafts,
            },
          },
        };
      });
    },
    [activeLevel]
  );

  const handleStartDay = useCallback(
    (dayNum) => {
      if (!activeLevel || !levelProgress) return;
      const levelInfo = LEVEL_DATA[activeLevel];
      const dayMeta = levelInfo.days.find((d) => d.day === dayNum);
      const sessionKey = `day-${dayNum}`;
      const baseTitle = `${levelInfo.shortLabel} Day ${dayNum} · ${dayMeta?.title || ''}`;

      setState((prev) => {
        const cur = prev.progress[activeLevel];
        const filtered = cur.recentDays.filter((d) => d !== dayNum);
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [activeLevel]: {
              ...cur,
              recentDays: [...filtered, dayNum].slice(-2),
            },
          },
        };
      });

      // 1. Resume unfinished mid-round draft if present
      const draft = levelProgress.drafts?.[sessionKey];
      if (
        draft &&
        Array.isArray(draft.queueIds) &&
        draft.index < draft.queueIds.length
      ) {
        const draftWords = draft.queueIds
          .map((id) => levelInfo.wordById[id])
          .filter(Boolean);
        if (draftWords.length > 0 && draft.index < draftWords.length) {
          setSession({
            levelKey: activeLevel,
            sessionKey,
            title: baseTitle,
            words: draftWords,
            initialIndex: draft.index,
            initialMode: draft.mode || 'flashcard',
            initialStats: draft.stats || { known: 0, wrong: 0 },
          });
          return;
        }
      }

      // 2. Otherwise start with unmastered words for this day (skip already mastered)
      const allDayWords = getWordsForLevelDay(activeLevel, dayNum);
      const masteredSet = new Set(levelProgress.masteredIds);
      const unmastered = allDayWords.filter((w) => !masteredSet.has(w.id));

      if (unmastered.length > 0) {
        setSession({
          levelKey: activeLevel,
          sessionKey,
          title: baseTitle,
          words: unmastered,
          initialIndex: 0,
          initialMode: 'flashcard',
          initialStats: { known: 0, wrong: 0 },
        });
      } else {
        // All 50 mastered -> enter full-day review mode
        setSession({
          levelKey: activeLevel,
          sessionKey,
          title: `${baseTitle}（复习）`,
          words: allDayWords,
          initialIndex: 0,
          initialMode: 'flashcard',
          initialStats: { known: 0, wrong: 0 },
        });
      }
    },
    [activeLevel, levelProgress]
  );

  const handleStartReviewTwoDays = useCallback(() => {
    if (!activeLevel || !levelProgress) return;
    const levelInfo = LEVEL_DATA[activeLevel];
    const targetDays =
      levelProgress.recentDays.length >= 2
        ? levelProgress.recentDays.slice(-2)
        : levelProgress.recentDays.length === 1
          ? [
              levelProgress.recentDays[0],
              levelProgress.recentDays[0] === 1
                ? 2
                : levelProgress.recentDays[0] - 1,
            ]
          : [1, 2];

    const uniqueDays = Array.from(new Set(targetDays)).sort((a, b) => a - b);
    const sessionKey = `review-${uniqueDays.join('-')}`;
    const baseTitle = `${levelInfo.shortLabel}复习 Day ${uniqueDays.join(' & ')}`;

    const draft = levelProgress.drafts?.[sessionKey];
    if (
      draft &&
      Array.isArray(draft.queueIds) &&
      draft.index < draft.queueIds.length
    ) {
      const draftWords = draft.queueIds
        .map((id) => levelInfo.wordById[id])
        .filter(Boolean);
      if (draftWords.length > 0 && draft.index < draftWords.length) {
        setSession({
          levelKey: activeLevel,
          sessionKey,
          title: baseTitle,
          words: draftWords,
          initialIndex: draft.index,
          initialMode: draft.mode || 'flashcard',
          initialStats: draft.stats || { known: 0, wrong: 0 },
        });
        return;
      }
    }

    const words = shuffleArray(
      uniqueDays.flatMap((d) => getWordsForLevelDay(activeLevel, d))
    );
    setSession({
      levelKey: activeLevel,
      sessionKey,
      title: baseTitle,
      words,
      initialIndex: 0,
      initialMode: 'flashcard',
      initialStats: { known: 0, wrong: 0 },
    });
  }, [activeLevel, levelProgress]);

  const handleStartWrongBook = useCallback(() => {
    if (!activeLevel || !levelProgress) return;
    const levelInfo = LEVEL_DATA[activeLevel];
    const words = levelProgress.wrongIds
      .map((id) => levelInfo.wordById[id])
      .filter(Boolean);
    if (words.length === 0) return;
    setSession({
      levelKey: activeLevel,
      sessionKey: 'wrong-book',
      title: `${levelInfo.shortLabel}错题本专项练`,
      words: shuffleArray(words),
      initialIndex: 0,
      initialMode: 'flashcard',
      initialStats: { known: 0, wrong: 0 },
    });
  }, [activeLevel, levelProgress]);

  const handleResetProgress = useCallback(() => {
    if (!activeLevel) return;
    setState((prev) => resetLevelProgress(prev, activeLevel));
  }, [activeLevel]);

  return (
    <div className="app-shell">
      {!activeLevel ? (
        <LevelSelectView
          state={state}
          onSelectLevel={handleSelectLevel}
          onToggleTheme={handleToggleTheme}
          onToggleAccent={handleToggleAccent}
        />
      ) : session ? (
        <StudyView
          key={`${session.levelKey}-${session.sessionKey}`}
          levelKey={session.levelKey}
          sessionKey={session.sessionKey}
          title={session.title}
          initialWords={session.words}
          initialIndex={session.initialIndex}
          initialMode={session.initialMode}
          initialStats={session.initialStats}
          accent={state.accent}
          theme={state.theme}
          onBack={() => setSession(null)}
          onToggleTheme={handleToggleTheme}
          onToggleAccent={handleToggleAccent}
          onMarkMastered={handleMarkMastered}
          onMarkWrong={handleMarkWrong}
          onRecordCheckIn={handleRecordCheckIn}
          onSaveDraft={handleSaveDraft}
          onClearDraft={handleClearDraft}
        />
      ) : (
        <HomeView
          levelKey={activeLevel}
          levelProgress={levelProgress}
          accent={state.accent}
          theme={state.theme}
          onSwitchLevelScreen={handleSwitchLevelScreen}
          onToggleTheme={handleToggleTheme}
          onToggleAccent={handleToggleAccent}
          onStartDay={handleStartDay}
          onStartReviewTwoDays={handleStartReviewTwoDays}
          onStartWrongBook={handleStartWrongBook}
          onResetProgress={handleResetProgress}
        />
      )}
    </div>
  );
}
