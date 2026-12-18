import type {
  AccessibilitySettings,
  CharacterEmotion,
  CharacterId,
  CompetencyId,
  CvdMode,
  ExtendedStageId,
  LocalSaveState,
  StorySaveSlot,
  TextSpeed,
} from '../types/app';

const STORAGE_KEY = 'lockdown_logic_gates_save_v1';
const VALID_COMPETENCIES: CompetencyId[] = [
  'mixed',
  'propositions',
  'connectives',
  'conditionals',
  'tautologies',
  'inference',
];

const VALID_STAGES: ExtendedStageId[] = [
  'forum',
  'tribunal',
  'server',
  'archive',
  'lockdown',
  'corridor',
  'lockdown_hall',
];

export const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  theme: 'dark',
  cvd: 'none',
  highContrast: false,
  largeText: false,
  reducedMotion: false,
  textSpeed: 'normal',
  sfxEnabled: true,
  sfxVolume: 0.35,
};

export const DEFAULT_SAVE_STATE: LocalSaveState = {
  version: 1,
  completedModules: [],
  moduleWarmupAnswers: {},
  classicBestPercent: 0,
  topicBestPercents: {},
  topicEndlessHighScores: {},
  endlessHighScore: 0,
  totalAnswered: 0,
  trialFailures: 0,
  storySaveSlots: {},
  accessibility: DEFAULT_ACCESSIBILITY,
};

export function loadLocalSave(): LocalSaveState {
  if (typeof window === 'undefined') return DEFAULT_SAVE_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE_STATE;
    const parsed = JSON.parse(raw) as Partial<LocalSaveState>;
    return validateSaveState(parsed);
  } catch {
    return DEFAULT_SAVE_STATE;
  }
}

export function persistLocalSave(state: LocalSaveState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function validateSaveState(raw: unknown): LocalSaveState {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Save file must contain a valid JSON object.');
  }
  const obj = raw as Record<string, unknown>;
  const completedModules = Array.isArray(obj.completedModules)
    ? obj.completedModules
        .filter((m): m is string => typeof m === 'string' && /^module_[1-6]$/.test(m))
        .slice(0, 6)
    : [];
  const moduleWarmupAnswers: Record<string, number> = {};
  if (obj.moduleWarmupAnswers && typeof obj.moduleWarmupAnswers === 'object') {
    for (const [k, v] of Object.entries(obj.moduleWarmupAnswers)) {
      if (typeof v === 'number' && Number.isInteger(v)) {
        moduleWarmupAnswers[k] = v;
      }
    }
  }

  const moduleSetIndices: Record<string, number> = {};
  if (obj.moduleSetIndices && typeof obj.moduleSetIndices === 'object') {
    for (const [k, v] of Object.entries(obj.moduleSetIndices)) {
      if (/^module_[1-6]$/.test(k) && typeof v === 'number' && Number.isInteger(v) && v >= 0) {
        moduleSetIndices[k] = v;
      }
    }
  }

  const topicBestPercents: Partial<Record<CompetencyId, number>> = {};
  if (obj.topicBestPercents && typeof obj.topicBestPercents === 'object') {
    for (const [k, v] of Object.entries(obj.topicBestPercents)) {
      if (
        VALID_COMPETENCIES.includes(k as CompetencyId) &&
        typeof v === 'number' &&
        Number.isFinite(v)
      ) {
        topicBestPercents[k as CompetencyId] = Math.min(100, Math.max(0, Math.round(v)));
      }
    }
  }

  const topicEndlessHighScores: Partial<Record<CompetencyId, number>> = {};
  if (obj.topicEndlessHighScores && typeof obj.topicEndlessHighScores === 'object') {
    for (const [k, v] of Object.entries(obj.topicEndlessHighScores)) {
      if (
        VALID_COMPETENCIES.includes(k as CompetencyId) &&
        typeof v === 'number' &&
        Number.isFinite(v)
      ) {
        topicEndlessHighScores[k as CompetencyId] = Math.min(
          10000,
          Math.max(0, Math.round(v))
        );
      }
    }
  }

  const storySaveSlots: Partial<Record<'1' | '2' | '3', StorySaveSlot>> = {};
  if (obj.storySaveSlots && typeof obj.storySaveSlots === 'object') {
    for (const key of ['1', '2', '3'] as const) {
      const slotRaw = (obj.storySaveSlots as Record<string, unknown>)[key];
      if (slotRaw && typeof slotRaw === 'object') {
        const s = slotRaw as Partial<StorySaveSlot>;
        if (
          typeof s.chapterTitle === 'string' &&
          typeof s.sceneLabel === 'string' &&
          typeof s.lineIndex === 'number' &&
          typeof s.updatedAt === 'string'
        ) {
          storySaveSlots[key] = {
            slotIndex: Number(key) as 1 | 2 | 3,
            chapterId: s.chapterId === 'chapter_1' ? 'chapter_1' : 'chapter_0',
            chapterTitle: s.chapterTitle.slice(0, 80),
            sceneLabel: s.sceneLabel.slice(0, 120),
            lineIndex: Math.max(0, Math.round(s.lineIndex)),
            stage: VALID_STAGES.includes(s.stage as ExtendedStageId)
              ? (s.stage as ExtendedStageId)
              : 'forum',
            speaker:
              typeof s.speaker === 'string'
                ? (s.speaker.slice(0, 24) as CharacterId | '???' | 'Narrator' | 'ALEX')
                : undefined,
            character:
              typeof s.character === 'string'
                ? (s.character.slice(0, 24) as CharacterId)
                : undefined,
            emotion:
              typeof s.emotion === 'string' ? (s.emotion as CharacterEmotion) : undefined,
            excerpt: typeof s.excerpt === 'string' ? s.excerpt.slice(0, 160) : undefined,
            lockdownBlue: Boolean(s.lockdownBlue),
            updatedAt: s.updatedAt.slice(0, 48),
          };
        }
      }
    }
  }

  const accRaw = (obj.accessibility ?? {}) as Partial<AccessibilitySettings>;
  const validTextSpeed: TextSpeed =
    accRaw.textSpeed === 'slow' ||
    accRaw.textSpeed === 'fast' ||
    accRaw.textSpeed === 'instant'
      ? accRaw.textSpeed
      : 'normal';

  const accessibility: AccessibilitySettings = {
    theme: accRaw.theme === 'light' ? 'light' : 'dark',
    cvd: (
      accRaw.cvd === 'protanopia' ||
      accRaw.cvd === 'deuteranopia' ||
      accRaw.cvd === 'tritanopia'
        ? accRaw.cvd
        : 'none'
    ) as CvdMode,
    highContrast: Boolean(accRaw.highContrast),
    largeText: Boolean(accRaw.largeText),
    reducedMotion: Boolean(accRaw.reducedMotion),
    textSpeed: validTextSpeed,
    sfxEnabled: accRaw.sfxEnabled !== undefined ? Boolean(accRaw.sfxEnabled) : true,
    sfxVolume:
      typeof accRaw.sfxVolume === 'number' && accRaw.sfxVolume >= 0 && accRaw.sfxVolume <= 1
        ? accRaw.sfxVolume
        : 0.35,
  };

  return {
    version: 1,
    completedModules,
    moduleWarmupAnswers,
    moduleSetIndices,
    classicBestPercent:
      typeof obj.classicBestPercent === 'number'
        ? Math.min(100, Math.max(0, Math.round(obj.classicBestPercent)))
        : 0,
    topicBestPercents,
    topicEndlessHighScores,
    endlessHighScore:
      typeof obj.endlessHighScore === 'number'
        ? Math.min(10000, Math.max(0, Math.round(obj.endlessHighScore)))
        : 0,
    totalAnswered:
      typeof obj.totalAnswered === 'number'
        ? Math.min(100000, Math.max(0, Math.round(obj.totalAnswered)))
        : 0,
    trialFailures:
      typeof obj.trialFailures === 'number'
        ? Math.min(10000, Math.max(0, Math.round(obj.trialFailures)))
        : 0,
    customBoard:
      obj.customBoard && typeof obj.customBoard === 'object'
        ? (obj.customBoard as LocalSaveState['customBoard'])
        : undefined,
    storySaveSlots,
    accessibility,
  };
}

export function exportSaveAsJson(state: LocalSaveState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'lockdown-logic-gates-save.json';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
