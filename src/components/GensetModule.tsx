import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Fuel,
  HelpCircle,
  RefreshCw,
  ShieldCheck,
  Zap,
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
  GensetInputs,
  GensetRedundancy,
  GensetResults,
} from '../types/engineering';
import { formatNumber } from '../utils/calculations';
import { ParamSliderInput } from './ParamInput';

interface GensetModuleProps {
  inputs: GensetInputs;
  results: GensetResults;
  onChange: (next: GensetInputs) => void;
  onSyncFromCooling: () => void;
  coolingDesignKw: number;
  t: TranslationStrings;
  isDark: boolean;
}

const AUTONOMY_PRESETS = [12, 24, 48, 72];
const REDUNDANCY_OPTIONS: GensetRedundancy[] = ['N', 'N+1', '2N', '2N+1'];

export const GensetModule: React.FC<GensetModuleProps> = ({
  inputs,
  results,
  onChange,
  onSyncFromCooling,
  coolingDesignKw,
  t,
  isDark,
}) => {
  const update = <K extends keyof GensetInputs>(key: K, value: GensetInputs[K]) => {
    onChange({ ...inputs, [key]: value });
  };

  const capacityChartData = useMemo(
    () => [
      {
        name: 'Running',
        value: Math.round(results.runningDemandKva),
        color: '#64748b',
      },
      {
        name: 'Derated Req.',
        value: Math.round(results.deratedContinuousKva),
        color: '#0ea5e9',
      },
      {
        name: 'Duty PRP',
        value: Math.round(results.totalDutyPrpKva),
        color: '#06b6d4',
      },
      {
        name: `Installed (${inputs.redundancy})`,
        value: Math.round(results.totalInstalledPrpKva),
        color: '#2563eb',
      },
    ],
    [results, inputs.redundancy]
  );

  const autonomyChartData = useMemo(
    () =>
      results.autonomyScenarios.map((s) => ({
        name: `${s.hours}h`,
        hours: s.hours,
        tankLiters: s.tankLiters,
        isSelected: s.hours === inputs.fuelAutonomyHours,
      })),
    [results.autonomyScenarios, inputs.fuelAutonomyHours]
  );

  const gridStroke = isDark ? '#1e293b' : '#e2e8f0';
  const tickFill = isDark ? '#94a3b8' : '#475569';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#cbd5e1',
    borderRadius: '8px',
    color: isDark ? '#f1f5f9' : '#0f172a',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Module Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.genset.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.genset.subtitle}</p>
        </div>
        <div className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
          {t.genset.formulaDerate}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Parameter Inputs */}
        <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.common.inputParameters}
            </h2>
            <span className="text-xs text-cyan-600 dark:text-cyan-400 font-medium">
              ISO 8528-1 / NFPA 30
            </span>
          </div>

          <div className="space-y-5">
            <ParamSliderInput
              id="genset-it-load"
              label={t.genset.criticalItLoad}
              value={inputs.criticalItKw}
              onChange={(v) => update('criticalItKw', v)}
              min={20}
              max={10000}
              step={10}
              unit="kW"
              tooltip={t.genset.criticalItLoadTip}
              accent="cyan"
            />

            {/* Mechanical Cooling Load with Sync from Cooling Button */}
            <div className="space-y-2">
              <ParamSliderInput
                id="genset-mech-load"
                label={t.genset.mechCoolingLoad}
                value={inputs.mechCoolingKw}
                onChange={(v) => update('mechCoolingKw', v)}
                min={0}
                max={6000}
                step={5}
                unit="kW"
                tooltip={t.genset.mechCoolingLoadTip}
                accent="cyan"
              />
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Cooling Peak: {formatNumber(coolingDesignKw, 0)} kW
                </span>
                <button
                  type="button"
                  onClick={onSyncFromCooling}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/70 hover:bg-cyan-100 dark:hover:bg-cyan-900/50 transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t.actions.syncFromCooling}</span>
                </button>
              </div>
            </div>

            <ParamSliderInput
              id="genset-aux-load"
              label={t.genset.auxLoad}
              value={inputs.auxLoadKw}
              onChange={(v) => update('auxLoadKw', v)}
              min={0}
              max={1500}
              step={5}
              unit="kW"
              tooltip={t.genset.auxLoadTip}
              accent="cyan"
            />

            <ParamSliderInput
              id="genset-pf"
              label={t.genset.powerFactor}
              value={inputs.powerFactor}
              onChange={(v) => update('powerFactor', v)}
              min={0.7}
              max={1.0}
              step={0.01}
              unit="cos φ"
              tooltip={t.genset.powerFactorTip}
              accent="cyan"
            />

            <ParamSliderInput
              id="genset-step-load"
              label={t.genset.stepLoad}
              value={inputs.stepLoadPct}
              onChange={(v) => update('stepLoadPct', v)}
              min={0}
              max={40}
              step={1}
              unit="%"
              tooltip={t.genset.stepLoadTip}
              accent="cyan"
            />

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-5">
              <ParamSliderInput
                id="genset-altitude"
                label={t.genset.altitude}
                value={inputs.altitudeM}
                onChange={(v) => update('altitudeM', v)}
                min={0}
                max={3000}
                step={25}
                unit="m ASL"
                tooltip={t.genset.altitudeTip}
                accent="cyan"
              />

              <ParamSliderInput
                id="genset-room-temp"
                label={t.genset.roomTemp}
                value={inputs.roomTempC}
                onChange={(v) => update('roomTempC', v)}
                min={15}
                max={55}
                step={1}
                unit="°C"
                tooltip={t.genset.roomTempTip}
                accent="cyan"
              />
            </div>

            {/* Fuel Autonomy with Tier III/IV Quick Buttons */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <ParamSliderInput
                id="genset-autonomy"
                label={t.genset.fuelAutonomy}
                value={inputs.fuelAutonomyHours}
                onChange={(v) => update('fuelAutonomyHours', v)}
                min={4}
                max={168}
                step={2}
                unit={t.common.hours}
                tooltip={t.genset.fuelAutonomyTip}
                accent="cyan"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {AUTONOMY_PRESETS.map((hrs) => {
                  const active = inputs.fuelAutonomyHours === hrs;
                  return (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => update('fuelAutonomyHours', hrs)}
                      className={`py-1.5 text-xs font-mono font-semibold rounded-md border transition-colors ${
                        active
                          ? 'bg-cyan-600 text-white border-cyan-600'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-cyan-500/60'
                      }`}
                    >
                      {hrs}h
                    </button>
                  );
                })}
              </div>
            </div>

            <ParamSliderInput
              id="genset-fuel-load-factor"
              label={t.genset.fuelLoadFactor}
              value={inputs.fuelLoadFactorPct}
              onChange={(v) => update('fuelLoadFactorPct', v)}
              min={50}
              max={100}
              step={5}
              unit="%"
              tooltip={t.genset.fuelLoadFactorTip}
              accent="cyan"
            />

            {/* Redundancy Topology */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t.genset.redundancy}
                </span>
                <span title={t.genset.redundancyTip} className="text-slate-400">
                  <HelpCircle className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
                {REDUNDANCY_OPTIONS.map((topo) => {
                  const active = inputs.redundancy === topo;
                  return (
                    <button
                      key={topo}
                      type="button"
                      onClick={() => update('redundancy', topo)}
                      className={`py-2 text-xs font-mono font-semibold rounded-md transition-colors ${
                        active
                          ? 'bg-cyan-600 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {topo}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Right Panel: Real-Time Calculation Results */}
        <section className="xl:col-span-7 space-y-6">
          {results.totalDeratePct > 10 && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <span className="font-semibold">{t.common.warning}: </span>
                {t.genset.deratingWarning}
              </div>
            </div>
          )}

          {/* Primary Continuous Power & ISO 8528 Ratings */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.common.realtimeResults}
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {t.genset.deratingFactor}: {formatNumber(results.combinedDerateFactor, 3)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {/* Derated Continuous Power */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Zap className="w-3.5 h-3.5 text-cyan-500" />
                  <span>{t.genset.continuousRequired}</span>
                </div>
                <div className="text-3xl font-mono font-bold text-cyan-600 dark:text-cyan-400 tracking-tight">
                  {formatNumber(results.deratedContinuousKva, 0)}{' '}
                  <span className="text-base font-semibold">kVA</span>
                </div>
                <div className="text-sm font-mono text-slate-700 dark:text-slate-300">
                  {formatNumber(results.deratedContinuousKw, 1)} kW (PF {inputs.powerFactor})
                </div>
              </div>

              {/* Per-Unit PRP Rating */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                  <span>{t.genset.prpLabel}</span>
                </div>
                <div className="text-3xl font-mono font-bold text-slate-900 dark:text-slate-50 tracking-tight">
                  {formatNumber(results.unitPrpKva, 0)}{' '}
                  <span className="text-base font-semibold text-sky-600 dark:text-sky-400">
                    kVA
                  </span>
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {formatNumber(results.unitPrpKw, 0)} kW / unit · {results.dutyUnits}+
                  {results.redundantUnits} ({inputs.redundancy})
                </div>
              </div>

              {/* Per-Unit ESP Rating */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Zap className="w-3.5 h-3.5 text-blue-500" />
                  <span>{t.genset.espLabel}</span>
                </div>
                <div className="text-3xl font-mono font-bold text-slate-900 dark:text-slate-50 tracking-tight">
                  {formatNumber(results.unitEspKva, 0)}{' '}
                  <span className="text-base font-semibold text-blue-600 dark:text-blue-400">
                    kVA
                  </span>
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {formatNumber(results.unitEspKw, 0)} kW / unit (110% PRP)
                </div>
              </div>
            </div>

            {/* Derating & Fleet Breakdown Hairline Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.genset.startingSurge}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                  +{formatNumber(results.startingSurgeKw, 1)} kW
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.genset.altitudeDerate}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                  -{formatNumber(results.altitudeDeratePct, 1)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.genset.tempDerate}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                  -{formatNumber(results.tempDeratePct, 1)}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.genset.fleetConfigTitle}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                  {results.totalUnits} × {formatNumber(results.unitPrpKva, 0)} kVA
                </div>
              </div>
            </div>
          </div>

          {/* Fuel Consumption & Bulk Tank Sizing */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Fuel className="w-4 h-4 text-cyan-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.genset.fuelSystemTitle}
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {t.genset.formulaFuel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.genset.fuelBurnRate}
                </div>
                <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
                  {formatNumber(
                    Math.max(results.fuelBurnAtDesignLoadLph, results.fuelBurnAtTargetFactorLph),
                    1
                  )}{' '}
                  <span className="text-sm font-medium text-slate-500">L/hr</span>
                </div>
                <div className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                  @ {inputs.fuelLoadFactorPct}% PRP ({formatNumber(results.fuelBurnAtDesignLoadLph, 1)} L/hr running)
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.genset.netFuelRequired} ({inputs.fuelAutonomyHours}h)
                </div>
                <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
                  {formatNumber(results.netFuelVolumeLiters, 0)}{' '}
                  <span className="text-sm font-medium text-slate-500">{t.common.liters}</span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {formatNumber(results.netFuelVolumeLiters / 1000, 1)} m³
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.genset.recommendedTank}
                </div>
                <div className="mt-1 text-2xl font-mono font-bold text-cyan-600 dark:text-cyan-400">
                  {formatNumber(results.recommendedTankLiters, 0)}{' '}
                  <span className="text-sm font-medium">{t.common.liters}</span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {formatNumber(results.recommendedTankLiters / 1000, 1)} m³ (+10% margin)
                </div>
              </div>
            </div>

            <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              {t.genset.tankMarginNote}
            </p>
          </div>

          {/* Dual Charts: Power Capacity (kVA) & Autonomy Tank Sizing (Liters) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                {t.genset.capacityChartTitle}
              </h3>
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={capacityChartData}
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
                      formatter={(val) => [`${formatNumber(Number(val ?? 0), 0)} kVA`, '']}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={32}>
                      {capacityChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                {t.genset.autonomyChartTitle}
              </h3>
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={autonomyChartData}
                    margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: tickFill, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      stroke={gridStroke}
                    />
                    <YAxis
                      tick={{ fill: tickFill, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      stroke={gridStroke}
                      tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`)}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => [`${formatNumber(Number(val ?? 0), 0)} L`, '']}
                    />
                    <Bar dataKey="tankLiters" radius={[4, 4, 0, 0]} barSize={32}>
                      {autonomyChartData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.isSelected ? '#06b6d4' : isDark ? '#334155' : '#94a3b8'}
                        />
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
