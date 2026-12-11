import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  Leaf,
  RefreshCw,
  TrendingDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TranslationStrings } from '../i18n/translations';
import type {
  CurrencyCode,
  PueInputs,
  PueResults,
} from '../types/engineering';
import {
  CURRENCY_DEFAULTS,
  HOURS_PER_YEAR,
  formatCurrency,
  formatNumber,
} from '../utils/calculations';
import { ParamSliderInput } from './ParamInput';

interface PueModuleProps {
  inputs: PueInputs;
  results: PueResults;
  onChange: (next: PueInputs) => void;
  onSyncFromModules: () => void;
  t: TranslationStrings;
  isDark: boolean;
}

const CURRENCIES: CurrencyCode[] = ['MYR', 'SGD', 'IDR', 'USD', 'JPY'];

export const PueModule: React.FC<PueModuleProps> = ({
  inputs,
  results,
  onChange,
  onSyncFromModules,
  t,
  isDark,
}) => {
  const update = <K extends keyof PueInputs>(key: K, value: PueInputs[K]) => {
    onChange({ ...inputs, [key]: value });
  };

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    onChange({
      ...inputs,
      currency: nextCurrency,
      tariffPerKwh: CURRENCY_DEFAULTS[nextCurrency].defaultTariff,
    });
  };

  const currencyMeta = CURRENCY_DEFAULTS[inputs.currency];

  const statusInfo = useMemo(() => {
    if (results.status === 'ultra_efficient') {
      return {
        label: t.pue.statusUltra,
        desc: t.pue.statusUltraDesc,
        textClass: 'text-emerald-600 dark:text-emerald-400',
        borderClass: 'border-emerald-200 dark:border-emerald-800/70',
        bgClass: 'bg-emerald-50/70 dark:bg-emerald-950/30',
        barColor: '#10b981',
        Icon: CheckCircle2,
      };
    }
    if (results.status === 'modern_standard') {
      return {
        label: t.pue.statusModern,
        desc: t.pue.statusModernDesc,
        textClass: 'text-cyan-600 dark:text-cyan-400',
        borderClass: 'border-cyan-200 dark:border-cyan-800/70',
        bgClass: 'bg-cyan-50/70 dark:bg-cyan-950/30',
        barColor: '#06b6d4',
        Icon: Gauge,
      };
    }
    return {
      label: t.pue.statusOptimize,
      desc: t.pue.statusOptimizeDesc,
      textClass: 'text-amber-600 dark:text-amber-400',
      borderClass: 'border-amber-200 dark:border-amber-800/70',
      bgClass: 'bg-amber-50/70 dark:bg-amber-950/30',
      barColor: '#f59e0b',
      Icon: AlertTriangle,
    };
  }, [results.status, t]);

  // Linear benchmark marker position for PUE 1.00 to 2.20
  const markerPct = Math.min(100, Math.max(0, ((results.pue - 1.0) / (2.2 - 1.0)) * 100));

  const energyBreakdownData = useMemo(
    () => [
      { name: 'IT Load', mwh: Math.round(results.annualItMwh), color: '#06b6d4' },
      { name: 'Cooling', mwh: Math.round(results.annualCoolingMwh), color: '#10b981' },
      { name: 'UPS/Dist.', mwh: Math.round(results.annualPowerLossMwh), color: '#f59e0b' },
      { name: 'Misc', mwh: Math.round(results.annualMiscMwh), color: '#64748b' },
    ],
    [results]
  );

  const sensitivityData = useMemo(() => {
    const costAtPue = (targetPue: number) =>
      Math.round(inputs.itPowerKw * targetPue * HOURS_PER_YEAR * inputs.tariffPerKwh);

    return [
      {
        name: t.pue.currentDesign,
        cost: Math.round(results.annualTotalCost),
        color: statusInfo.barColor,
      },
      {
        name: 'PUE 1.50',
        cost: costAtPue(1.5),
        color: isDark ? '#475569' : '#94a3b8',
      },
      {
        name: 'PUE 1.35',
        cost: costAtPue(1.35),
        color: '#0ea5e9',
      },
      {
        name: 'PUE 1.25',
        cost: costAtPue(1.25),
        color: '#10b981',
      },
    ];
  }, [inputs.itPowerKw, inputs.tariffPerKwh, results.annualTotalCost, statusInfo.barColor, t, isDark]);

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const tickFill = isDark ? '#94a3b8' : '#475569';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#cbd5e1',
    borderRadius: '8px',
    color: isDark ? '#f1f5f9' : '#0f172a',
    fontSize: '12px',
  };

  const StatusIcon = statusInfo.Icon;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.pue.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.pue.subtitle}</p>
        </div>
        <div className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
          {t.pue.formulaPue}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Inputs */}
        <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.common.inputParameters}
            </h2>
            <button
              type="button"
              onClick={onSyncFromModules}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.actions.syncFromModules}</span>
            </button>
          </div>

          <div className="space-y-5">
            <ParamSliderInput
              id="pue-it-power"
              label={t.pue.itPower}
              value={inputs.itPowerKw}
              onChange={(v) => update('itPowerKw', Math.max(1, v))}
              min={10}
              max={10000}
              step={10}
              unit="kW"
              tooltip={t.pue.itPowerTip}
              accent="cyan"
            />

            <ParamSliderInput
              id="pue-cooling-power"
              label={t.pue.coolingPower}
              value={inputs.coolingPowerKw}
              onChange={(v) => update('coolingPowerKw', v)}
              min={0}
              max={6000}
              step={5}
              unit="kW"
              tooltip={t.pue.coolingPowerTip}
              accent="emerald"
            />

            <ParamSliderInput
              id="pue-power-loss"
              label={t.pue.powerLoss}
              value={inputs.powerLossKw}
              onChange={(v) => update('powerLossKw', v)}
              min={0}
              max={2000}
              step={2}
              unit="kW"
              tooltip={t.pue.powerLossTip}
              accent="cyan"
            />

            <ParamSliderInput
              id="pue-misc-power"
              label={t.pue.miscPower}
              value={inputs.miscFacilityKw}
              onChange={(v) => update('miscFacilityKw', v)}
              min={0}
              max={1000}
              step={2}
              unit="kW"
              tooltip={t.pue.miscPowerTip}
              accent="emerald"
            />

            {/* Currency Switcher & Tariff Input */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <div className="space-y-2">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t.pue.currencyLabel}
                </span>
                <div className="grid grid-cols-5 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
                  {CURRENCIES.map((cur) => {
                    const active = inputs.currency === cur;
                    return (
                      <button
                        key={cur}
                        type="button"
                        onClick={() => handleCurrencyChange(cur)}
                        className={`py-1.5 text-xs font-mono font-semibold rounded-md transition-colors ${
                          active
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        {cur}
                      </button>
                    );
                  })}
                </div>
              </div>

              <ParamSliderInput
                id="pue-tariff"
                label={t.pue.tariffRate}
                value={inputs.tariffPerKwh}
                onChange={(v) => update('tariffPerKwh', v)}
                min={0}
                max={currencyMeta.maxTariff}
                step={currencyMeta.step}
                unit={`${inputs.currency}/kWh`}
                tooltip={t.pue.tariffRateTip}
                accent="emerald"
              />
            </div>
          </div>
        </section>

        {/* Right Panel: Real-Time PUE Gauge, Energy & Cost */}
        <section className="xl:col-span-7 space-y-6">
          {/* PUE Hero Readout & Benchmark Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{t.pue.pueScore}</div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className={`text-5xl font-mono font-bold tracking-tight ${statusInfo.textClass}`}>
                    {formatNumber(results.pue, 2)}
                  </span>
                  <span className="text-sm font-mono text-slate-500 dark:text-slate-400">
                    DCiE {formatNumber(results.dciePct, 1)}%
                  </span>
                </div>
              </div>

              <div
                className={`flex items-start gap-2.5 p-3 rounded-lg border max-w-sm ${statusInfo.bgClass} ${statusInfo.borderClass}`}
              >
                <StatusIcon className={`w-4 h-4 shrink-0 mt-0.5 ${statusInfo.textClass}`} />
                <div className="text-xs leading-relaxed">
                  <div className={`font-semibold ${statusInfo.textClass}`}>{statusInfo.label}</div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">{statusInfo.desc}</div>
                </div>
              </div>
            </div>

            {/* Linear Benchmark Gauge (1.00 - 2.20) */}
            <div className="mt-6 space-y-2" dir="ltr">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{t.pue.benchmarkTitle}</span>
                <span className="font-mono">
                  1.00 (Ideal) · 1.30 · 1.50 · 2.20
                </span>
              </div>
              <div className="relative h-3 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800">
                {/* 1.00 - 1.30 (25%) */}
                <div className="w-[25%] bg-emerald-500/80" />
                {/* 1.30 - 1.50 (16.7%) */}
                <div className="w-[16.7%] bg-cyan-500/80" />
                {/* 1.50 - 2.20 (58.3%) */}
                <div className="flex-1 bg-amber-500/75" />
                {/* Current Position Marker */}
                <div
                  style={{ left: `${markerPct}%` }}
                  className="absolute top-0 bottom-0 w-1 bg-slate-950 dark:bg-white -translate-x-1/2 shadow"
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>1.00</span>
                <span>1.30</span>
                <span>1.50</span>
                <span>1.85</span>
                <span>2.20+</span>
              </div>
            </div>

            {/* Power Summary Hairline Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.pue.totalFacilityPower}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {formatNumber(results.totalFacilityKw, 1)} kW
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.pue.nonItOverhead}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {formatNumber(results.nonItOverheadKw, 1)} kW
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.pue.annualEnergy}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatNumber(results.annualTotalMwh, 0)} MWh
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.pue.estimatedCo2}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                  <Leaf className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span>{formatNumber(results.estimatedAnnualCo2Tonnes, 0)} t</span>
                </div>
              </div>
            </div>
          </div>

          {/* Annual OPEX & Optimization Savings Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.pue.annualCost}
                </div>
                <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
                  {formatCurrency(results.annualTotalCost, inputs.currency)}
                </div>
                <div className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                  8,760 h × {inputs.tariffPerKwh} {inputs.currency}/kWh
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.pue.annualOverheadCost}
                </div>
                <div className="mt-1 text-2xl font-mono font-bold text-amber-600 dark:text-amber-400">
                  {formatCurrency(results.annualOverheadCost, inputs.currency)}
                </div>
                <div className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                  {formatNumber(
                    results.annualTotalCost > 0
                      ? (results.annualOverheadCost / results.annualTotalCost) * 100
                      : 0,
                    1
                  )}
                  % of total OPEX
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <TrendingDown className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{t.pue.annualSavingsTitle}</span>
                </div>
                <div className="mt-1 text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(results.potentialAnnualSavingsAt125, inputs.currency)}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  / {t.common.year}
                </div>
              </div>
            </div>
          </div>

          {/* Dual Charts: Annual MWh Breakdown & PUE Cost Sensitivity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                {t.pue.energyBreakdownTitle}
              </h3>
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={energyBreakdownData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: tickFill, fontSize: 11 }}
                      stroke={gridStroke}
                    />
                    <YAxis
                      tick={{ fill: tickFill, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      stroke={gridStroke}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => [`${formatNumber(Number(val ?? 0), 0)} MWh`, '']}
                    />
                    <Bar dataKey="mwh" radius={[4, 4, 0, 0]} barSize={32}>
                      {energyBreakdownData.map((item, idx) => (
                        <Cell key={idx} fill={item.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                {t.pue.sensitivityTitle}
              </h3>
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={sensitivityData}
                    margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: tickFill, fontSize: 11 }}
                      stroke={gridStroke}
                    />
                    <YAxis
                      tick={{ fill: tickFill, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      stroke={gridStroke}
                      tickFormatter={(v: number) =>
                        v >= 1_000_000
                          ? `${(v / 1_000_000).toFixed(1)}M`
                          : v >= 1_000
                          ? `${(v / 1_000).toFixed(0)}k`
                          : `${v}`
                      }
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => [formatCurrency(Number(val ?? 0), inputs.currency), '']}
                    />
                    <Bar dataKey="cost" radius={[4, 4, 0, 0]} barSize={32}>
                      {sensitivityData.map((item, idx) => (
                        <Cell key={idx} fill={item.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
