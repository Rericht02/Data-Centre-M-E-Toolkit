import React, { useMemo } from 'react';
import {
  AlertTriangle,
  HelpCircle,
  Snowflake,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TranslationStrings } from '../i18n/translations';
import type {
  ChillerRedundancy,
  ChillerType,
  ContainmentType,
  CoolingInputs,
  CoolingResults,
} from '../types/engineering';
import { formatNumber } from '../utils/calculations';
import { ParamSliderInput } from './ParamInput';

interface CoolingModuleProps {
  inputs: CoolingInputs;
  results: CoolingResults;
  onChange: (next: CoolingInputs) => void;
  t: TranslationStrings;
  isDark: boolean;
}

const CHART_COLORS = ['#10b981', '#06b6d4', '#3b82f6', '#f59e0b', '#64748b'];

export const CoolingModule: React.FC<CoolingModuleProps> = ({
  inputs,
  results,
  onChange,
  t,
  isDark,
}) => {
  const update = <K extends keyof CoolingInputs>(key: K, value: CoolingInputs[K]) => {
    onChange({ ...inputs, [key]: value });
  };

  const heatCompositionData = useMemo(() => {
    const items = [
      { name: t.cooling.chartItLoad, value: Number(results.itHeatKw.toFixed(1)) },
      { name: t.cooling.chartElecLoss, value: Number(results.electricalLossKw.toFixed(1)) },
      {
        name: t.cooling.chartBuildingPeople,
        value: Number((results.buildingHeatKw + results.personnelHeatKw).toFixed(1)),
      },
      ...(results.containmentOverheadKw > 0.1
        ? [
            {
              name: t.cooling.chartContainment,
              value: Number(results.containmentOverheadKw.toFixed(1)),
            },
          ]
        : []),
      { name: t.cooling.chartSafetyMargin, value: Number(results.safetyMarginKw.toFixed(1)) },
    ];
    return items.filter((i) => i.value > 0);
  }, [results, t]);

  const containmentOptions: { value: ContainmentType; label: string }[] = [
    { value: 'hot_aisle', label: t.cooling.containmentHot },
    { value: 'cold_aisle', label: t.cooling.containmentCold },
    { value: 'open_room', label: t.cooling.containmentOpen },
  ];

  const chillerOptions: { value: ChillerType; label: string }[] = [
    { value: 'water_cooled_mag_bearing', label: t.cooling.chillerWaterMag },
    { value: 'water_cooled_centrifugal', label: t.cooling.chillerWaterCentrifugal },
    { value: 'air_cooled', label: t.cooling.chillerAir },
  ];

  const redundancyOptions: ChillerRedundancy[] = ['N+1', '2N'];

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
            {t.cooling.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.cooling.subtitle}</p>
        </div>
        <div className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
          {t.cooling.formulaTr}
        </div>
      </div>

      {/* Main Split Workspace: Inputs (Left) | Real-Time Results & Charts (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Input Parameters */}
        <section className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.common.inputParameters}
            </h2>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              ASHRAE TC 9.9
            </span>
          </div>

          <div className="space-y-5">
            <ParamSliderInput
              id="cooling-it-load"
              label={t.cooling.itLoad}
              value={inputs.itLoadKw}
              onChange={(v) => update('itLoadKw', v)}
              min={20}
              max={10000}
              step={10}
              unit="kW"
              tooltip={t.cooling.itLoadTip}
              accent="emerald"
            />

            <ParamSliderInput
              id="cooling-racks"
              label={t.cooling.rackCount}
              value={inputs.rackCount}
              onChange={(v) => update('rackCount', Math.max(1, Math.round(v)))}
              min={2}
              max={1500}
              step={1}
              unit={t.common.racks}
              tooltip={t.cooling.rackCountTip}
              accent="emerald"
            />

            {/* Containment Segmented Control */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t.cooling.containment}
                </span>
                <span title={t.cooling.containmentTip} className="text-slate-400">
                  <HelpCircle className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
                {containmentOptions.map((opt) => {
                  const active = inputs.containment === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => update('containment', opt.value)}
                      className={`px-2.5 py-2 text-xs font-medium rounded-md transition-colors text-center ${
                        active
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <ParamSliderInput
              id="cooling-ups-loss"
              label={t.cooling.upsLoss}
              value={inputs.upsLossPct}
              onChange={(v) => update('upsLossPct', v)}
              min={2}
              max={18}
              step={0.5}
              unit="%"
              tooltip={t.cooling.upsLossTip}
              accent="emerald"
            />

            <ParamSliderInput
              id="cooling-envelope"
              label={t.cooling.buildingEnvelope}
              value={inputs.buildingEnvelopeKw}
              onChange={(v) => update('buildingEnvelopeKw', v)}
              min={0}
              max={500}
              step={1}
              unit="kW"
              tooltip={t.cooling.buildingEnvelopeTip}
              accent="emerald"
            />

            <ParamSliderInput
              id="cooling-personnel"
              label={t.cooling.personnel}
              value={inputs.personnelCount}
              onChange={(v) => update('personnelCount', Math.round(v))}
              min={0}
              max={60}
              step={1}
              unit={t.common.persons}
              tooltip={t.cooling.personnelTip}
              accent="emerald"
            />

            <ParamSliderInput
              id="cooling-margin"
              label={t.cooling.safetyMargin}
              value={inputs.safetyMarginPct}
              onChange={(v) => update('safetyMarginPct', v)}
              min={0}
              max={35}
              step={1}
              unit="%"
              tooltip={t.cooling.safetyMarginTip}
              accent="emerald"
            />

            {/* Chiller Type Selector */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="chiller-type-select"
                  className="text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  {t.cooling.chillerType}
                </label>
                <span title={t.cooling.chillerTypeTip} className="text-slate-400">
                  <HelpCircle className="w-3.5 h-3.5" />
                </span>
              </div>
              <select
                id="chiller-type-select"
                value={inputs.chillerType}
                onChange={(e) => update('chillerType', e.target.value as ChillerType)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
              >
                {chillerOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <ParamSliderInput
              id="cooling-ambient"
              label={t.cooling.ambientTemp}
              value={inputs.ambientTempC}
              onChange={(v) => update('ambientTempC', v)}
              min={15}
              max={48}
              step={0.5}
              unit="°C"
              tooltip={t.cooling.ambientTempTip}
              accent="emerald"
            />

            {/* Chiller Redundancy Topology */}
            <div className="space-y-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.cooling.redundancySelect}
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
                {redundancyOptions.map((topo) => {
                  const active = inputs.chillerRedundancy === topo;
                  return (
                    <button
                      key={topo}
                      type="button"
                      onClick={() => update('chillerRedundancy', topo)}
                      className={`py-2 text-xs font-mono font-semibold rounded-md transition-colors ${
                        active
                          ? 'bg-emerald-600 text-white shadow-sm'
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

        {/* Right Panel: Real-Time Calculation Results & Charts */}
        <section className="xl:col-span-7 space-y-6">
          {/* Advisory Warnings */}
          {(inputs.ambientTempC > 38 || results.kwPerRack > 10) && (
            <div className="space-y-2">
              {inputs.ambientTempC > 38 && (
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <div>
                    <span className="font-semibold">{t.common.warning}: </span>
                    {t.cooling.highAmbientWarning}
                  </div>
                </div>
              )}
              {results.kwPerRack > 10 && (
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <div>
                    <span className="font-semibold">{t.common.warning}: </span>
                    {t.cooling.highDensityWarning}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Primary KPI Strip */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.common.realtimeResults}
              </h2>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {t.cooling.formulaCop}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Total Cooling Load */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Snowflake className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{t.cooling.totalCoolingLoad}</span>
                </div>
                <div className="text-3xl font-mono font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                  {formatNumber(results.totalCoolingTr, 1)}{' '}
                  <span className="text-base font-semibold">TR</span>
                </div>
                <div className="text-sm font-mono text-slate-700 dark:text-slate-300">
                  {formatNumber(results.totalCoolingKw, 1)} kW Thermal
                </div>
              </div>

              {/* Plant Efficiency kW/TR, COP, EER */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Thermometer className="w-3.5 h-3.5 text-teal-500" />
                  <span>{t.cooling.plantEfficiency}</span>
                </div>
                <div className="text-3xl font-mono font-bold text-slate-900 dark:text-slate-50 tracking-tight">
                  {formatNumber(results.plantKwPerTr, 2)}{' '}
                  <span className="text-base font-semibold text-teal-600 dark:text-teal-400">
                    kW/TR
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <span>COP {formatNumber(results.cop, 2)}</span>
                  <span aria-hidden="true">·</span>
                  <span>EER {formatNumber(results.eer, 1)}</span>
                </div>
              </div>

              {/* Electrical Power Draw */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Wind className="w-3.5 h-3.5 text-cyan-500" />
                  <span>{t.cooling.coolingElecDesign}</span>
                </div>
                <div className="text-3xl font-mono font-bold text-cyan-600 dark:text-cyan-400 tracking-tight">
                  {formatNumber(results.designCoolingElecKw, 1)}{' '}
                  <span className="text-base font-semibold">kW</span>
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {t.cooling.coolingElecOperating}: {formatNumber(results.operatingCoolingElecKw, 1)} kW
                </div>
              </div>
            </div>

            {/* Sensible vs Latent & Rack Density hairline row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.cooling.sensibleHeat}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {formatNumber(results.sensibleLoadKw, 1)} kW
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.cooling.latentHeat}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {formatNumber(results.latentLoadKw, 1)} kW
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.cooling.shrLabel}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatNumber(results.sensibleHeatRatio, 3)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {t.cooling.rackDensity}
                </div>
                <div className="mt-0.5 text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {formatNumber(results.kwPerRack, 2)} {t.common.perRack}
                </div>
              </div>
            </div>
          </div>

          {/* Chiller Configuration Comparison Table (N+1 vs 2N) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t.cooling.chillerConfigTitle}
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {t.common.topology}: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{inputs.chillerRedundancy}</strong>
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2 text-start font-medium">{t.common.topology}</th>
                    <th className="py-2 text-end font-medium">{t.common.duty} + {t.common.redundant}</th>
                    <th className="py-2 text-end font-medium">{t.cooling.chillerPerUnit}</th>
                    <th className="py-2 text-end font-medium">{t.cooling.chillerTotalInstalled}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono">
                  {[
                    { key: 'N+1' as const, cfg: results.nPlus1Config },
                    { key: '2N' as const, cfg: results.twoNConfig },
                  ].map(({ key, cfg }) => {
                    const isSelected = inputs.chillerRedundancy === key;
                    return (
                      <tr
                        key={key}
                        onClick={() => update('chillerRedundancy', key)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 text-slate-900 dark:text-slate-50'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <td className="py-3 text-start font-semibold">
                          {key} {isSelected && <span className="text-xs font-sans font-medium text-emerald-600 dark:text-emerald-400">· {t.common.recommended}</span>}
                        </td>
                        <td className="py-3 text-end">
                          {cfg.dutyUnits} + {cfg.redundantUnits} ({cfg.totalUnits} {t.common.units})
                        </td>
                        <td className="py-3 text-end">
                          {formatNumber(cfg.unitCapacityTr, 0)} TR{' '}
                          <span className="text-xs text-slate-500">
                            ({formatNumber(cfg.unitCapacityKw, 0)} kW)
                          </span>
                        </td>
                        <td className="py-3 text-end font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatNumber(cfg.totalInstalledTr, 0)} TR
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Heat Composition Visualizations (Donut + Horizontal Bar) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              {t.cooling.heatBreakdownTitle}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              {/* Donut Chart */}
              <div className="h-60 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={heatCompositionData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {heatCompositionData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => [`${formatNumber(Number(val ?? 0), 1)} kW`, '']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Bar Chart */}
              <div className="h-60 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={heatCompositionData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: tickFill, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                      stroke={gridStroke}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={118}
                      tick={{ fill: tickFill, fontSize: 11 }}
                      stroke={gridStroke}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val) => [`${formatNumber(Number(val ?? 0), 1)} kW`, '']}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={18}>
                      {heatCompositionData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Clean unboxed legend row */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
              {heatCompositionData.map((item, idx) => {
                const share =
                  results.totalCoolingKw > 0
                    ? (item.value / results.totalCoolingKw) * 100
                    : 0;
                return (
                  <div key={item.name} className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    <span>{item.name}</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {formatNumber(item.value, 1)} kW ({formatNumber(share, 1)}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
