export type CompetencyId =
  | 'propositions'
  | 'connectives'
  | 'conditionals'
  | 'tautologies'
  | 'inference'
  | 'mixed';

export type CharacterId =
  | 'Alex'
  | 'Rose'
  | 'Marco'
  | 'Sora'
  | 'Myles'
  | 'Hana'
  | 'Dimitri'
  | 'Lukas'
  | 'AXIOM'
  | 'Police Officer'
  | 'Reporter';

export type CharacterEmotion =
  | 'normal'
  | 'talking'
  | 'talking_happy'
  | 'smiling'
  | 'evil_laugh'
  | 'worried'
  | 'scared'
  | 'angry'
  | 'shocked'
  | 'thinking'
  | 'embarrassed'
  | 'determined'
  | 'relieved'
  | 'panicked'
  | 'mute_masked'
  | 'hurt_chest'
  | 'hurt_headache'
  | 'hurt_staggered'
  | 'hurt_collapse'
  | 'bruised_hurt'
  | 'bruised_dazed'
  | 'bruised_talking'
  | 'mastermind_cold'
  | 'mastermind_smug'
  | 'mastermind_scheming'
  | 'mastermind_unhinged'
  | 'mastermind_explaining';

export type StageId = 'forum' | 'tribunal' | 'server' | 'archive';
export type ExtendedStageId =
  | StageId
  | 'lockdown'
  | 'corridor'
  | 'lockdown_hall'
  | 'media_lab'
  | 'courtyard_walkway'
  | 'detention_wing'
  | 'showdown_hall'
  | 'campus_gates_night'
  | 'commercial_black';

export type PromptType = 'recall' | 'cross_exam';

export type QuestionSource = 'curated' | 'gemini_verified' | 'procedural';

export interface TrialQuestion {
  id: string;
  competency: CompetencyId;
  promptType: PromptType;
  difficulty: 1 | 2 | 3;
  speaker: CharacterId;
  stage: StageId;
  statement: string;
  contextClues: string[];
  symbolicForm: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  randomSeed: number;
  source: QuestionSource;
  isPublic?: boolean;
  createdByUid?: string;
}

export type CvdMode = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
export type TextSpeed = 'slow' | 'normal' | 'fast' | 'instant';
export type StoryDifficulty = 'easy' | 'normal' | 'hard';

export interface AccessibilitySettings {
  theme: 'dark' | 'light';
  cvd: CvdMode;
  highContrast: boolean;
  largeText: boolean;
  reducedMotion: boolean;
  textSpeed: TextSpeed;
  sfxEnabled: boolean;
  sfxVolume: number;
}

export interface StickyNoteNode {
  id: string;
  symbol: string;
  text: string;
  truthValue: boolean;
  x: number;
  y: number;
}

export type BinaryOperator = 'AND' | 'OR' | 'IMPLIES' | 'IFF';
export type LogicOperator = 'NOT' | BinaryOperator;

export interface LogicStringEdge {
  id: string;
  operator: LogicOperator;
  sourceId: string;
  targetId?: string;
  groupId?: string;
  bend?: { x: number; y: number };
}

export interface GroupStringBox {
  id: string;
  label: string;
  nodeIds: string[];
  operator: BinaryOperator;
}

export interface LogicBoardSnapshot {
  id: string;
  name: string;
  nodes: StickyNoteNode[];
  edges: LogicStringEdge[];
  groups: GroupStringBox[];
}

export interface StorySaveSlot {
  slotIndex: 1 | 2 | 3;
  chapterId?:
    | 'chapter_0'
    | 'chapter_1'
    | 'chapter_1_part4'
    | 'chapter_2'
    | 'chapter_3'
    | 'chapter_4'
    | 'chapter_a';
  chapterTitle: string;
  sceneLabel: string;
  lineIndex: number;
  difficulty?: StoryDifficulty;
  stage?: ExtendedStageId;
  speaker?: CharacterId | '???' | 'Narrator' | 'ALEX';
  character?: CharacterId;
  emotion?: CharacterEmotion;
  excerpt?: string;
  lockdownBlue?: boolean;
  updatedAt: string;
}

export interface LocalSaveState {
  version: number;
  completedModules: string[];
  moduleWarmupAnswers: Record<string, number>;
  moduleSetIndices?: Record<string, number>;
  classicBestPercent: number;
  topicBestPercents?: Partial<Record<CompetencyId, number>>;
  topicEndlessHighScores?: Partial<Record<CompetencyId, number>>;
  endlessHighScore: number;
  totalAnswered: number;
  trialFailures?: number;
  customBoard?: LogicBoardSnapshot;
  storySaveSlots?: Partial<Record<'1' | '2' | '3', StorySaveSlot>>;
  accessibility: AccessibilitySettings;
}

export type AppSection =
  | 'title'
  | 'hub'
  | 'story'
  | 'lessons'
  | 'board'
  | 'practice'
  | 'options';
