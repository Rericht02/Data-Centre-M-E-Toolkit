import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Gauge,
  Globe,
  Layers,
  Moon,
  RotateCcw,
  Snowflake,
  Sun,
  Zap,
} from 'lucide-react';
import { CoolingModule } from './components/CoolingModule';
import { GensetModule } from './components/GensetModule';
import { PueModule } from './components/PueModule';
import { SummaryModule } from './components/SummaryModule';
import { LANGUAGES, TRANSLATIONS } from './i18n/translations';
import type { LanguageCode, ModuleTab, ToolkitState } from './types/engineering';
import {
  calculateCooling,
  calculateGenset,
  calculatePue,
  createCyberjayaPreset,
  createDefaultState,
  formatNumber,
} from './utils/calculations';
import { exportEngineeringCsv } from './utils/exportReport';

const STORAGE_KEY_STATE = 'dc_me_toolkit_2026_state_v1';
const STORAGE_KEY_LANG = 'dc_me_toolkit_2026_lang_v1';
const STORAGE_KEY_THEME = 'dc_me_toolkit_2026_theme_v1';

function loadInitialState(): ToolkitState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STATE);
    if (raw) {
      const parsed = JSON.parse(raw) as ToolkitState;
      if (parsed && parsed.cooling && parsed.genset && parsed.pue && parsed.meta) {
        return parsed;
      }
    }
  } catch {
    // Ignore invalid storage
  }
  return createDefaultState();
}

function loadInitialLang(): LanguageCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_LANG) as LanguageCode | null;
    if (saved && saved in TRANSLATIONS) return saved;
  } catch {
    // Default to Bahasa Melayu
  }
  return 'ms';
}

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Default Dark Mode
  }
  return 'dark';
}

export default function App() {
  const [state, setState] = useState<ToolkitState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<ModuleTab>('cooling');
  const [lang, setLang] = useState<LanguageCode>(loadInitialLang);
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const langDropdownRef = useRef<HTMLDivElement>(null);
  const exportDropdownRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const t = TRANSLATIONS[lang];
  const currentLangOption = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  const isDark = theme === 'dark';

  // Sync HTML dark class, lang attribute, and RTL/LTR direction
  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = currentLangOption.dir;
    try {
      localStorage.setItem(STORAGE_KEY_LANG, lang);
    } catch {
      // ignore
    }
  }, [lang, currentLangOption.dir]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  // Close dropdowns on outside click
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  };

  // Real-time engineering calculation engines (pure, memoized)
  const coolingRes = useMemo(() => calculateCooling(state.cooling), [state.cooling]);
  const gensetRes = useMemo(() => calculateGenset(state.genset), [state.genset]);
  const pueRes = useMemo(() => calculatePue(state.pue), [state.pue]);

  // Cross-module actions
  const handleSyncGensetFromCooling = () => {
    setState((prev) => ({
      ...prev,
      genset: {
        ...prev.genset,
        criticalItKw: prev.cooling.itLoadKw,
        mechCoolingKw: Math.round(coolingRes.designCoolingElecKw),
      },
    }));
    showToast(t.actions.syncedNotice);
  };

  const handleSyncPueFromModules = () => {
    setState((prev) => ({
      ...prev,
      pue: {
        ...prev.pue,
        itPowerKw: prev.cooling.itLoadKw,
        coolingPowerKw: Math.round(coolingRes.operatingCoolingElecKw),
        powerLossKw: Math.round(coolingRes.electricalLossKw),
        miscFacilityKw: Math.round(prev.genset.auxLoadKw * 0.5),
      },
    }));
    showToast(t.actions.syncedNotice);
  };

  const handleLoadCyberjayaPreset = () => {
    setState(createCyberjayaPreset());
    showToast(t.actions.presetLoadedNotice);
  };

  const handleReset = () => {
    setState(createDefaultState());
    showToast(t.actions.resetNotice);
  };

  const handleExportCsv = () => {
    exportEngineeringCsv(state, coolingRes, gensetRes, pueRes, t);
    setExportMenuOpen(false);
    showToast(t.actions.csvExportedNotice);
  };

  const handleExportPdf = () => {
    setExportMenuOpen(false);
    // Allow dropdown to close before triggering native PDF/print dialog
    window.setTimeout(() => {
      window.print();
    }, 100);
  };

  const navItems: {
    id: ModuleTab;
    label: string;
    shortLabel: string;
    metric: string;
    Icon: React.FC<{ className?: string }>;
    accentClass: string;
  }[] = [
    {
      id: 'cooling',
      label: t.nav.cooling,
      shortLabel: t.nav.coolingShort,
      metric: `${formatNumber(coolingRes.totalCoolingTr, 0)} TR · ${formatNumber(coolingRes.plantKwPerTr, 2)} kW/TR`,
      Icon: Snowflake,
      accentClass: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      id: 'genset',
      label: t.nav.genset,
      shortLabel: t.nav.gensetShort,
      metric: `${gensetRes.dutyUnits}+${gensetRes.redundantUnits} × ${formatNumber(gensetRes.unitPrpKva, 0)} kVA`,
      Icon: Zap,
      accentClass: 'text-cyan-600 dark:text-cyan-400',
    },
    {
      id: 'pue',
      label: t.nav.pue,
      shortLabel: t.nav.pueShort,
      metric: `PUE ${formatNumber(pueRes.pue, 2)}`,
      Icon: Gauge,
      accentClass: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      id: 'summary',
      label: t.nav.summary,
      shortLabel: t.nav.summaryShort,
      metric: `${formatNumber(state.cooling.itLoadKw, 0)} kW IT`,
      Icon: Layers,
      accentClass: 'text-cyan-600 dark:text-cyan-400',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Application Header Bar */}
      <header className="sticky top-0 z-30 h-14 px-4 lg:px-6 flex items-center justify-between gap-4 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 no-print">
        {/* Brand Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-cyan-500/15 border border-slate-800 dark:border-cyan-500/30 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-cyan-400" />
          </div>
          <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap truncate">
            {t.appTitle}
          </span>
        </div>

        {/* Right Utility Controls: Theme Toggle + Multi-Language Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label={isDark ? t.actions.lightMode : t.actions.darkMode}
            title={isDark ? t.actions.lightMode : t.actions.darkMode}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          {/* Language Dropdown */}
          <div ref={langDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-expanded={langMenuOpen}
              className="inline-flex items-center gap-2 h-9 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <span className="hidden sm:inline">{currentLangOption.label}</span>
              <span className="sm:hidden font-mono">{currentLangOption.shortLabel}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {langMenuOpen && (
              <div className="absolute end-0 mt-1.5 w-56 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-40">
                {LANGUAGES.map((opt) => {
                  const selected = opt.code === lang;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        setLang(opt.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full px-3.5 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {opt.dir === 'rtl' && (
                          <span className="text-[10px] font-mono text-slate-400">RTL</span>
                        )}
                        {selected && <Check className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Shell: Left Sidebar + Workspace Content */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-e border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4 justify-between no-print">
          <div className="space-y-6">
            <nav aria-label="Engineering Modules" className="space-y-1">
              {navItems.map(({ id, label, metric, Icon, accentClass }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-lg text-start transition-colors ${
                      active
                        ? 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-50'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        active ? accentClass : 'text-slate-400 dark:text-slate-500'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold leading-snug truncate">{label}</div>
                      <div className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {metric}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>

            {/* Quick Live Summary Box in Sidebar */}
            <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3 px-1">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {state.meta.projectName}
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">IT Load</dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {formatNumber(state.cooling.itLoadKw, 0)} kW
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">Cooling</dt>
                  <dd className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatNumber(coolingRes.totalCoolingTr, 0)} TR
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">Genset PRP</dt>
                  <dd className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                    {formatNumber(gensetRes.totalInstalledPrpKva, 0)} kVA
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">PUE</dt>
                  <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {formatNumber(pueRes.pue, 2)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <div>ASHRAE TC 9.9 · ISO 8528-1</div>
            <div>NFPA 30 · Uptime Tier III / IV</div>
          </div>
        </aside>

        {/* Main Workspace Container */}
        <main className="flex-1 min-w-0 pb-20 lg:pb-10">
          {/* Workspace Action Toolbar (Preset, Export PDF/CSV, Reset) */}
          <div className="px-4 sm:px-6 lg:px-8 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2.5 no-print">
            <button
              type="button"
              onClick={handleLoadCyberjayaPreset}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">{t.actions.loadCyberjaya}</span>
              <span className="md:hidden">{t.actions.loadCyberjayaShort}</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {/* Export PDF / CSV Dropdown */}
              <div ref={exportDropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setExportMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="hidden sm:inline">{t.actions.exportReport}</span>
                  <span className="sm:hidden">PDF / CSV</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {exportMenuOpen && (
                  <div className="absolute end-0 mt-1.5 w-48 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl z-40">
                    <button
                      type="button"
                      onClick={handleExportPdf}
                      className="w-full px-3.5 py-2.5 text-xs text-start flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <FileText className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
                      <span>{t.actions.exportPdf}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="w-full px-3.5 py-2.5 text-xs text-start flex items-center gap-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{t.actions.exportCsv}</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.actions.reset}</span>
              </button>
            </div>
          </div>

          {/* Active Screen Module */}
          <div className={`max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 ${activeTab !== 'summary' ? 'no-print' : ''}`}>
            {activeTab === 'cooling' && (
              <CoolingModule
                inputs={state.cooling}
                results={coolingRes}
                onChange={(cooling) => setState((prev) => ({ ...prev, cooling }))}
                t={t}
                isDark={isDark}
              />
            )}

            {activeTab === 'genset' && (
              <GensetModule
                inputs={state.genset}
                results={gensetRes}
                onChange={(genset) => setState((prev) => ({ ...prev, genset }))}
                onSyncFromCooling={handleSyncGensetFromCooling}
                coolingDesignKw={coolingRes.designCoolingElecKw}
                t={t}
                isDark={isDark}
              />
            )}

            {activeTab === 'pue' && (
              <PueModule
                inputs={state.pue}
                results={pueRes}
                onChange={(pue) => setState((prev) => ({ ...prev, pue }))}
                onSyncFromModules={handleSyncPueFromModules}
                t={t}
                isDark={isDark}
              />
            )}

            {activeTab === 'summary' && (
              <SummaryModule
                state={state}
                coolingRes={coolingRes}
                gensetRes={gensetRes}
                pueRes={pueRes}
                onUpdateMeta={(meta) => setState((prev) => ({ ...prev, meta }))}
                t={t}
              />
            )}
          </div>

          {/* Print-Only Summary Report when user triggers Export PDF from tabs 1–3 */}
          {activeTab !== 'summary' && (
            <div className="hidden print:block px-2 py-2">
              <SummaryModule
                state={state}
                coolingRes={coolingRes}
                gensetRes={gensetRes}
                pueRes={pueRes}
                onUpdateMeta={() => {}}
                t={t}
                isPrintClone
              />
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 no-print"
      >
        {navItems.map(({ id, shortLabel, Icon, accentClass }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center justify-center py-2.5 px-1 gap-1 transition-colors ${
                active
                  ? 'text-slate-900 dark:text-slate-50'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? accentClass : ''}`} />
              <span className="text-[11px] font-medium truncate max-w-full">{shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Transient Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-16 lg:bottom-6 end-4 lg:end-6 z-50 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-slate-50 dark:text-slate-900 text-xs font-medium shadow-lg border border-slate-700 dark:border-slate-300 no-print"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
