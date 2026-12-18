import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  Contrast,
  Download,
  Eye,
  Gauge,
  HardDrive,
  Info,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Type,
  Upload,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { soundEngine } from '../lib/audio';
import { signInWithGoogle, signOutUser } from '../lib/firebase';
import { exportSaveAsJson, validateSaveState } from '../lib/storage';
import type {
  AccessibilitySettings,
  CvdMode,
  LocalSaveState,
  TextSpeed,
} from '../types/app';
import { BottomControlBar } from './BottomControlBar';
import { StageBackdrop } from './StageBackdrop';
import { UnifiedHeader } from './UnifiedHeader';

type OptionsTab = 'graphics' | 'audio' | 'save' | 'about';

interface OptionsViewProps {
  user: User | null;
  saveState: LocalSaveState;
  onUpdateAccessibility: (patch: Partial<AccessibilitySettings>) => void;
  onImportSave: (nextState: LocalSaveState) => void;
  onResetProgress: () => void;
  onBackToMenu: () => void;
}

function ToggleSwitch({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border p-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
        checked
          ? 'border-yellow-300 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500'
          : 'border-slate-400/70 bg-slate-300 dark:border-slate-600 dark:bg-slate-800'
      }`}
    >
      <span
        className={`inline-block h-5.5 w-5.5 rounded-full shadow-md transition-transform duration-200 ${
          checked
            ? 'translate-x-6 bg-white'
            : 'translate-x-0 bg-white dark:bg-slate-300'
        }`}
      />
    </button>
  );
}

const TABS: { id: OptionsTab; label: string; icon: typeof Monitor }[] = [
  { id: 'graphics', label: 'Graphics', icon: Monitor },
  { id: 'audio', label: 'Audio', icon: Volume2 },
  { id: 'save', label: 'Save', icon: HardDrive },
  { id: 'about', label: 'About This Game', icon: Info },
];

export function OptionsView({
  user,
  saveState,
  onUpdateAccessibility,
  onImportSave,
  onResetProgress,
  onBackToMenu,
}: OptionsViewProps) {
  const { accessibility } = saveState;
  const [activeTab, setActiveTab] = useState<OptionsTab>('graphics');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<LocalSaveState | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validated = validateSaveState(parsed);
      setPendingImport(validated);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Invalid save file format.'
      );
    } finally {
      e.target.value = '';
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (pendingImport) {
          soundEngine.playBack();
          setPendingImport(null);
        } else if (confirmResetOpen) {
          soundEngine.playBack();
          setConfirmResetOpen(false);
        } else {
          onBackToMenu();
        }
        return;
      }

      if (pendingImport || confirmResetOpen) return;

      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select')) return;

      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const curIdx = TABS.findIndex((t) => t.id === activeTab);
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx = (curIdx + delta + TABS.length) % TABS.length;
        soundEngine.playMenuHover();
        setActiveTab(TABS[nextIdx].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, pendingImport, confirmResetOpen, onBackToMenu]);

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden">
      <StageBackdrop stage="forum" />
      <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[1]" />

      <UnifiedHeader
        title="Options"
        backLabel="Main Menu"
        onBack={onBackToMenu}
        completedModulesCount={saveState.completedModules.length}
        bestPercent={saveState.classicBestPercent}
      />

      <div className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
        {/* 4 Icon Category Tabs */}
        <div className="mb-5 flex justify-end">
          <div
            role="tablist"
            aria-label="Options Categories"
            className="aa-notched-sm flex flex-wrap items-center gap-1 border border-slate-300 bg-white/95 p-1 backdrop-blur dark:border-amber-400/35 dark:bg-slate-950/90"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    soundEngine.playSelect();
                    setActiveTab(tab.id);
                  }}
                  className={`aa-notched-sm inline-flex items-center gap-1.5 px-3 py-1.5 font-display text-xs font-bold uppercase transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950 shadow-sm'
                      : 'text-slate-700 hover:text-orange-700 dark:text-slate-300 dark:hover:text-amber-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact Icon-First Options Card */}
        <section className="aa-notched-plate border-2 border-amber-700/40 bg-[#FAF6ED]/95 p-6 text-slate-900 shadow-2xl backdrop-blur-md dark:border-amber-400/40 dark:bg-[#0D1322]/95 dark:text-slate-100 sm:p-7">
          <div className="mb-5 flex items-center gap-2.5 border-b border-amber-600/35 pb-3.5 dark:border-amber-400/30">
            {(() => {
              const current = TABS.find((t) => t.id === activeTab) ?? TABS[0];
              const ActiveIcon = current.icon;
              return (
                <>
                  <ActiveIcon className="h-5 w-5 text-orange-600 dark:text-amber-300" />
                  <h1 className="font-display text-xl font-extrabold uppercase">
                    {current.label}
                  </h1>
                </>
              );
            })()}
          </div>

          {activeTab === 'graphics' && (
            <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
              {/* Theme */}
              <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0">
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  {accessibility.theme === 'dark' ? (
                    <Moon className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Sun className="h-4 w-4 text-amber-600" />
                  )}
                  <span>Theme</span>
                </div>
                <div className="flex rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800">
                  {(['dark', 'light'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        onUpdateAccessibility({ theme: mode });
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                        accessibility.theme === mode
                          ? 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950 shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {mode === 'dark' ? (
                        <Moon className="h-3 w-3" />
                      ) : (
                        <Sun className="h-3 w-3" />
                      )}
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Color */}
              <div className="flex items-center justify-between gap-4 py-3.5">
                <label
                  htmlFor="cvd-select"
                  className="flex items-center gap-2.5 text-sm font-semibold"
                >
                  <Eye className="h-4 w-4 text-rose-600 dark:text-amber-400" />
                  <span>Color</span>
                </label>
                <select
                  id="cvd-select"
                  value={accessibility.cvd}
                  onChange={(e) => {
                    soundEngine.playSelect();
                    onUpdateAccessibility({ cvd: e.target.value as CvdMode });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="none">Standard</option>
                  <option value="protanopia">Protanopia</option>
                  <option value="deuteranopia">Deuteranopia</option>
                  <option value="tritanopia">Tritanopia</option>
                </select>
              </div>

              {/* Switch Toggles */}
              {[
                {
                  key: 'highContrast' as const,
                  label: 'High Contrast',
                  icon: Contrast,
                },
                {
                  key: 'largeText' as const,
                  label: 'Larger Text',
                  icon: Type,
                },
                {
                  key: 'reducedMotion' as const,
                  label: 'Reduced Motion',
                  icon: Sparkles,
                },
              ].map((item) => {
                const RowIcon = item.icon;
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 py-3.5 last:pb-0"
                  >
                    <div className="flex items-center gap-2.5 text-sm font-semibold">
                      <RowIcon className="h-4 w-4 text-slate-500 dark:text-amber-300" />
                      <span>{item.label}</span>
                    </div>
                    <ToggleSwitch
                      checked={accessibility[item.key]}
                      label={item.label}
                      onToggle={() => {
                        soundEngine.playSelect();
                        onUpdateAccessibility({ [item.key]: !accessibility[item.key] });
                      }}
                    />
                  </div>
                );
              })}
              {/* Text Speed */}
              <div className="flex flex-wrap items-center justify-between gap-4 py-3.5 last:pb-0">
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  <Gauge className="h-4 w-4 text-orange-600 dark:text-amber-300" />
                  <span>Text Speed</span>
                </div>
                <div className="flex rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800">
                  {(
                    [
                      { id: 'slow', label: 'Slow' },
                      { id: 'normal', label: 'Normal' },
                      { id: 'fast', label: 'Fast' },
                      { id: 'instant', label: 'Instant' },
                    ] as { id: TextSpeed; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        onUpdateAccessibility({ textSpeed: opt.id });
                      }}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                        (accessibility.textSpeed ?? 'normal') === opt.id
                          ? 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950 shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'audio' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-sm font-semibold">
                  {accessibility.sfxEnabled ? (
                    <Volume2 className="h-4 w-4 text-amber-500" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-slate-400" />
                  )}
                  <span>Sound Effects</span>
                </div>
                <ToggleSwitch
                  checked={accessibility.sfxEnabled}
                  label="Sound Effects"
                  onToggle={() => {
                    soundEngine.playSelect();
                    onUpdateAccessibility({ sfxEnabled: !accessibility.sfxEnabled });
                  }}
                />
              </div>

              <div className="flex items-center gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={accessibility.sfxVolume}
                  onChange={(e) =>
                    onUpdateAccessibility({ sfxVolume: Number(e.target.value) })
                  }
                  aria-label="Volume"
                  className="flex-1 accent-rose-600 dark:accent-amber-400"
                />
                <span className="w-10 text-right font-mono text-xs font-bold tabular-nums">
                  {Math.round(accessibility.sfxVolume * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => soundEngine.playCorrect()}
                  className="aa-notched-sm inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3 py-1.5 font-display text-xs font-bold uppercase text-slate-900 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <Play className="h-3 w-3" />
                  Test
                </button>
              </div>
            </div>
          )}

          {activeTab === 'save' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center gap-2.5 text-xs font-semibold">
                  <UserIcon className="h-4 w-4 text-rose-600 dark:text-amber-400" />
                  <span>{user ? user.displayName || user.email : 'Local Save'}</span>
                </div>
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      signOutUser();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 whitespace-nowrap shrink-0"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      signInWithGoogle();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110 whitespace-nowrap shrink-0"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Sign In
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playConfirm();
                    exportSaveAsJson(saveState);
                  }}
                  className="aa-notched-sm inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2 font-display text-xs font-bold uppercase text-slate-900 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Download className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  Export
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    fileInputRef.current?.click();
                  }}
                  className="aa-notched-sm inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2 font-display text-xs font-bold uppercase text-slate-900 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Upload className="h-3.5 w-3.5 text-emerald-500" />
                  Import
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    setConfirmResetOpen(true);
                  }}
                  className="aa-notched-sm inline-flex items-center gap-2 border border-rose-500/45 px-4 py-2 font-display text-xs font-bold uppercase text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              {importError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{importError}</p>
              )}
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-extrabold tracking-tight text-slate-950 dark:text-amber-300">
                  LOCKDOWN: Logic Gates
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Grade 11 General Mathematics · Quarter 4 (DepEd Strengthened SHS Curriculum)
                </p>
              </div>

              <div>
                <div className="mb-1.5 font-display text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Curriculum Competencies
                </div>
                <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                  <li>01. Identify logical propositions vs. non-propositions</li>
                  <li>02. Differentiate simple from compound propositions</li>
                  <li>03. Illustrate basic logical connectives (¬, ∧, ∨, →, ↔)</li>
                  <li>04. Determine truth values in practical situations</li>
                  <li>05. Illustrate tautologies and contradictions</li>
                  <li>06. Apply rules of inference and replacement</li>
                  <li>07. Evaluate arguments using formal logic</li>
                </ul>
              </div>

              <div className="space-y-2.5 rounded-xl border border-amber-600/30 bg-amber-50/75 p-4 text-xs leading-relaxed text-slate-800 dark:border-amber-400/25 dark:bg-slate-950/70 dark:text-slate-300">
                <p>
                  This instructional material is created as an academic requirement of PC 213, University of Cebu - Lapu-Lapu and Mandaue (A.Y. 2026-2027). This is a non-profit, academic work used strictly for educational means.
                </p>
                <p>
                  Adapted under the Fair Use provisions of the Intellectual Property Code of the Philippines (Republic Act No. 8293, Sections 184 and 185). All rights remain with the original copyright holders.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Confirm Import Modal */}
      {pendingImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="aa-notched-plate w-full max-w-md border-2 border-amber-400/50 bg-[#FAF6ED] p-6 text-slate-900 dark:bg-[#0D1322] dark:text-slate-100">
            <h3 className="font-display text-lg font-extrabold uppercase">
              Import Save File?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Replace current progress ({pendingImport.completedModules.length} modules, Best {pendingImport.classicBestPercent}%)?
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setPendingImport(null);
                }}
                className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playConfirm();
                  onImportSave(pendingImport);
                  setPendingImport(null);
                }}
                className="aa-notched-sm border border-amber-300 bg-amber-400 px-4 py-2 font-display text-xs font-extrabold uppercase text-slate-950 hover:bg-amber-300"
              >
                Import
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="aa-notched-plate w-full max-w-md border-2 border-rose-500/60 bg-[#FAF6ED] p-6 text-slate-900 dark:bg-[#0D1322] dark:text-slate-100">
            <h3 className="font-display text-lg font-extrabold uppercase">
              Reset Progress?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Clear completed modules and local scores?
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setConfirmResetOpen(false);
                }}
                className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playDamage();
                  onResetProgress();
                  setConfirmResetOpen(false);
                }}
                className="aa-notched-sm bg-rose-700 px-4 py-2 font-display text-xs font-extrabold uppercase text-white hover:bg-rose-600"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
      <BottomControlBar
        leftCaption="Adjust theme, color vision filters, sound effects, and local save backups."
        controls={[
          { keys: '←/→', action: 'Switch Tab' },
          { keys: 'F1', action: 'Help' },
          { keys: 'Esc', action: 'Main Menu' },
        ]}
      />
    </div>
  );
}
