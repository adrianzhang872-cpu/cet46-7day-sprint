const STORAGE_KEY = 'cet46_7day_sprint_v1';

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const EMPTY_LEVEL_PROGRESS = {
  masteredIds: [],
  wrongIds: [],
  checkIns: [],
  recentDays: [],
  drafts: {}, // { [sessionKey]: { queueIds: string[], index: number, mode: string, stats: { known, wrong } } }
};

function sanitizeDrafts(rawDrafts) {
  if (!rawDrafts || typeof rawDrafts !== 'object') return {};
  const clean = {};
  for (const [k, v] of Object.entries(rawDrafts)) {
    if (
      v &&
      typeof v === 'object' &&
      Array.isArray(v.queueIds) &&
      typeof v.index === 'number'
    ) {
      clean[k] = {
        queueIds: v.queueIds,
        index: v.index,
        mode: typeof v.mode === 'string' ? v.mode : 'flashcard',
        stats:
          v.stats && typeof v.stats === 'object'
            ? {
                known: Number(v.stats.known) || 0,
                wrong: Number(v.stats.wrong) || 0,
              }
            : { known: 0, wrong: 0 },
      };
    }
  }
  return clean;
}

function sanitizeLevelProgress(raw) {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_LEVEL_PROGRESS, drafts: {} };
  return {
    masteredIds: Array.isArray(raw.masteredIds) ? raw.masteredIds : [],
    wrongIds: Array.isArray(raw.wrongIds) ? raw.wrongIds : [],
    checkIns: Array.isArray(raw.checkIns) ? raw.checkIns : [],
    recentDays: Array.isArray(raw.recentDays) ? raw.recentDays : [],
    drafts: sanitizeDrafts(raw.drafts),
  };
}

const DEFAULT_STATE = {
  selectedLevel: null,
  accent: 'US',
  theme: 'dark',
  progress: {
    cet4: { ...EMPTY_LEVEL_PROGRESS, drafts: {} },
    cet6: { ...EMPTY_LEVEL_PROGRESS, drafts: {} },
  },
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      selectedLevel:
        parsed.selectedLevel === 'cet4' || parsed.selectedLevel === 'cet6'
          ? parsed.selectedLevel
          : null,
      accent: parsed.accent === 'UK' ? 'UK' : 'US',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      progress: {
        cet4: sanitizeLevelProgress(parsed.progress?.cet4),
        cet6: sanitizeLevelProgress(parsed.progress?.cet6),
      },
    };
  } catch {
    return {
      ...DEFAULT_STATE,
      progress: {
        cet4: { ...EMPTY_LEVEL_PROGRESS, drafts: {} },
        cet6: { ...EMPTY_LEVEL_PROGRESS, drafts: {} },
      },
    };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in private browsing
  }
}

export function resetLevelProgress(currentState, levelKey) {
  const next = {
    ...currentState,
    progress: {
      ...currentState.progress,
      [levelKey]: { ...EMPTY_LEVEL_PROGRESS, drafts: {} },
    },
  };
  saveState(next);
  return next;
}
