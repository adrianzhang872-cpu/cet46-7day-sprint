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
  const [session, setSession] = useState(null); // { levelKey, title, words }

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

  const handleStartDay = useCallback(
    (dayNum) => {
      if (!activeLevel) return;
      const levelInfo = LEVEL_DATA[activeLevel];
      const dayMeta = levelInfo.days.find((d) => d.day === dayNum);
      const words = getWordsForLevelDay(activeLevel, dayNum);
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
      setSession({
        levelKey: activeLevel,
        title: `${levelInfo.shortLabel} Day ${dayNum} · ${dayMeta?.title || ''}`,
        words,
      });
    },
    [activeLevel]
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
    const words = shuffleArray(
      uniqueDays.flatMap((d) => getWordsForLevelDay(activeLevel, d))
    );
    setSession({
      levelKey: activeLevel,
      title: `${levelInfo.shortLabel}复习 Day ${uniqueDays.join(' & ')}`,
      words,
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
      title: `${levelInfo.shortLabel}错题本专项练`,
      words: shuffleArray(words),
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
          levelKey={session.levelKey}
          title={session.title}
          initialWords={session.words}
          accent={state.accent}
          theme={state.theme}
          onBack={() => setSession(null)}
          onToggleTheme={handleToggleTheme}
          onToggleAccent={handleToggleAccent}
          onMarkMastered={handleMarkMastered}
          onMarkWrong={handleMarkWrong}
          onRecordCheckIn={handleRecordCheckIn}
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
