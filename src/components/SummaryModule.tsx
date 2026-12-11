import React from 'react';
import {
  ArrowRight,
  Building2,
  Cpu,
  Flame,
  Fuel,
  Gauge,
  Printer,
  Server,
  Snowflake,
  Zap,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n/translations';
import type {
  CoolingResults,
  GensetResults,
  ProjectMeta,
  PueResults,
  ToolkitState,
} from '../types/engineering';
import { formatCurrency, formatNumber } from '../utils/calculations';

interface SummaryModuleProps {
  state: ToolkitState;
  coolingRes: CoolingResults;
  gensetRes: GensetResults;
  pueRes: PueResults;
  onUpdateMeta: (meta: ProjectMeta) => void;
  t: TranslationStrings;
  isPrintClone?: boolean;
}

export const SummaryModule: React.FC<SummaryModuleProps> = ({
  state,
  coolingRes,
  gensetRes,
  pueRes,
  onUpdateMeta,
  t,
  isPrintClone = false,
}) => {
  const todayStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const pueStatusText =
    pueRes.status === 'ultra_efficient'
      ? t.pue.statusUltra
      : pueRes.status === 'modern_standard'
      ? t.pue.statusModern
      : t.pue.statusOptimize;

  const pueColorClass =
    pueRes.status === 'ultra_efficient'
      ? 'text-emerald-600 dark:text-emerald-400'
      : pueRes.status === 'modern_standard'
      ? 'text-cyan-600 dark:text-cyan-400'
      : 'text-amber-600 dark:text-amber-400';

  const specRows: { section?: string; param?: string; value?: string; basis?: string }[] = [
    { section: t.summary.sectionThermal },
    {
      param: t.cooling.itLoad,
      value: `${formatNumber(state.cooling.itLoadKw, 1)} kW`,
      basis: `${state.cooling.rackCount} ${t.common.racks} (${formatNumber(coolingRes.kwPerRack, 2)} ${t.common.perRack})`,
    },
    {
      param: t.cooling.totalCoolingLoad,
      value: `${formatNumber(coolingRes.totalCoolingKw, 1)} kW Thermal / ${formatNumber(coolingRes.totalCoolingTr, 1)} TR`,
      basis: `SHR ${formatNumber(coolingRes.sensibleHeatRatio, 3)} · +${state.cooling.safetyMarginPct}% margin`,
    },
    {
      param: t.cooling.plantEfficiency,
      value: `${formatNumber(coolingRes.plantKwPerTr, 2)} kW/TR`,
      basis: `COP ${formatNumber(coolingRes.cop, 2)} · EER ${formatNumber(coolingRes.eer, 1)} @ ${state.cooling.ambientTempC}°C`,
    },
    {
      param: t.cooling.chillerConfigTitle,
      value: `${coolingRes.activeConfig.dutyUnits}+${coolingRes.activeConfig.redundantUnits} (${coolingRes.activeConfig.topology}) × ${formatNumber(coolingRes.activeConfig.unitCapacityTr, 0)} TR`,
      basis: `${t.cooling.chillerTotalInstalled}: ${formatNumber(coolingRes.activeConfig.totalInstalledTr, 0)} TR`,
    },
    {
      param: t.cooling.coolingElecDesign,
      value: `${formatNumber(coolingRes.designCoolingElecKw, 1)} kW`,
      basis: `${t.cooling.coolingElecOperating}: ${formatNumber(coolingRes.operatingCoolingElecKw, 1)} kW`,
    },

    { section: t.summary.sectionElectrical },
    {
      param: t.genset.continuousRequired,
      value: `${formatNumber(gensetRes.deratedContinuousKva, 0)} kVA (${formatNumber(gensetRes.deratedContinuousKw, 1)} kW)`,
      basis: `PF ${state.genset.powerFactor} · ISO 8528 Derate: ${formatNumber(gensetRes.combinedDerateFactor, 3)}`,
    },
    {
      param: t.genset.prpLabel,
      value: `${gensetRes.dutyUnits}+${gensetRes.redundantUnits} (${state.genset.redundancy}) × ${formatNumber(gensetRes.unitPrpKva, 0)} kVA PRP`,
      basis: `${formatNumber(gensetRes.unitPrpKw, 0)} kW/unit · Installed: ${formatNumber(gensetRes.totalInstalledPrpKva, 0)} kVA`,
    },
    {
      param: t.genset.espLabel,
      value: `${formatNumber(gensetRes.unitEspKva, 0)} kVA ESP / unit`,
      basis: `Total Installed ESP: ${formatNumber(gensetRes.totalInstalledEspKva, 0)} kVA`,
    },
    {
      param: t.genset.fuelBurnRate,
      value: `${formatNumber(Math.max(gensetRes.fuelBurnAtDesignLoadLph, gensetRes.fuelBurnAtTargetFactorLph), 1)} L/hr`,
      basis: `${state.genset.fuelLoadFactorPct}% PRP load · 0.265 L/kWh`,
    },
    {
      param: t.genset.recommendedTank,
      value: `${formatNumber(gensetRes.recommendedTankLiters, 0)} ${t.common.liters} (${formatNumber(gensetRes.recommendedTankLiters / 1000, 1)} m³)`,
      basis: `${state.genset.fuelAutonomyHours} ${t.common.hours} autonomy (+10% NFPA 30 margin)`,
    },

    { section: t.summary.sectionEnergy },
    {
      param: t.pue.pueScore,
      value: `${formatNumber(pueRes.pue, 2)} (DCiE ${formatNumber(pueRes.dciePct, 1)}%)`,
      basis: pueStatusText,
    },
    {
      param: t.pue.totalFacilityPower,
      value: `${formatNumber(pueRes.totalFacilityKw, 1)} kW`,
      basis: `IT ${formatNumber(state.pue.itPowerKw, 0)} kW + Overhead ${formatNumber(pueRes.nonItOverheadKw, 0)} kW`,
    },
    {
      param: t.pue.annualEnergy,
      value: `${formatNumber(pueRes.annualTotalMwh, 0)} ${t.pue.mwhPerYear}`,
      basis: `${formatNumber(pueRes.estimatedAnnualCo2Tonnes, 0)} ${t.pue.tonnesPerYear}`,
    },
    {
      param: t.pue.annualCost,
      value: formatCurrency(pueRes.annualTotalCost, state.pue.currency),
      basis: `${state.pue.tariffPerKwh} ${state.pue.currency}/kWh · 8,760 h/yr`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            {t.summary.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t.summary.subtitle}</p>
        </div>
        {!isPrintClone && (
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 no-print">
            <Printer className="w-3.5 h-3.5" />
            <span>{t.summary.printHint}</span>
          </div>
        )}
      </div>

      {/* Project Metadata Header Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 print-break-inside-avoid">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {t.summary.projectName}
            </label>
            {isPrintClone ? (
              <div className="text-base font-bold text-slate-900">{state.meta.projectName}</div>
            ) : (
              <input
                type="text"
                value={state.meta.projectName}
                onChange={(e) => onUpdateMeta({ ...state.meta, projectName: e.target.value })}
                className="w-full px-3 py-1.5 text-sm font-semibold bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500"
              />
            )}
          </div>

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {t.summary.location}
            </label>
            {isPrintClone ? (
              <div className="text-sm font-medium text-slate-800">{state.meta.location}</div>
            ) : (
              <input
                type="text"
                value={state.meta.location}
                onChange={(e) => onUpdateMeta({ ...state.meta, location: e.target.value })}
                className="w-full px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500"
              />
            )}
          </div>

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              {t.summary.generatedDate}
            </label>
            <div className="px-3 py-1.5 text-sm font-mono font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg">
              {todayStr}
            </div>
          </div>
        </div>

        {/* Executive KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.cooling.totalCoolingLoad}</div>
            <div className="mt-1 text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {formatNumber(coolingRes.totalCoolingTr, 0)} TR
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {formatNumber(coolingRes.plantKwPerTr, 2)} kW/TR · {coolingRes.activeConfig.topology}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.genset.fleetConfigTitle}</div>
            <div className="mt-1 text-2xl font-mono font-bold text-cyan-600 dark:text-cyan-400">
              {gensetRes.dutyUnits}+{gensetRes.redundantUnits} × {formatNumber(gensetRes.unitPrpKva, 0)}
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              kVA PRP ({state.genset.redundancy}) · ISO 8528
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.genset.recommendedTank}</div>
            <div className="mt-1 text-2xl font-mono font-bold text-slate-900 dark:text-slate-50">
              {formatNumber(gensetRes.recommendedTankLiters, 0)} L
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {state.genset.fuelAutonomyHours}h autonomy (+10% margin)
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.pue.pueScore}</div>
            <div className={`mt-1 text-2xl font-mono font-bold ${pueColorClass}`}>
              {formatNumber(pueRes.pue, 2)}
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {formatCurrency(pueRes.annualTotalCost, state.pue.currency)} / {t.common.year}
            </div>
          </div>
        </div>
      </section>

      {/* Single-Line Capacity Block Diagram */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 print-break-inside-avoid">
        <div className="pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.summary.singleLineTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t.summary.singleLineSubtitle}
          </p>
        </div>

        {/* Structured Engineering Single-Line Flow (Responsive + RTL safe with dir="ltr" schematic) */}
        <div className="overflow-x-auto pb-2" dir="ltr">
          <div className="min-w-[780px] grid grid-cols-11 gap-3 items-center">
            {/* Column 1: Power Sources (Utility + Genset Plant) */}
            <div className="col-span-3 space-y-3">
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Building2 className="w-3.5 h-3.5 text-cyan-500" />
                  <span>{t.summary.nodeUtility}</span>
                </div>
                <div className="mt-1.5 text-base font-mono font-bold text-slate-900 dark:text-slate-100">
                  {formatNumber(pueRes.totalFacilityKw / state.genset.powerFactor, 0)} kVA
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {formatNumber(pueRes.totalFacilityKw, 0)} kW Facility Demand
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-cyan-50/60 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/70">
                <div className="flex items-center gap-2 text-xs font-medium text-cyan-700 dark:text-cyan-300">
                  <Zap className="w-3.5 h-3.5" />
                  <span>{t.summary.nodeGenset}</span>
                </div>
                <div className="mt-1.5 text-base font-mono font-bold text-cyan-700 dark:text-cyan-300">
                  {gensetRes.dutyUnits}+{gensetRes.redundantUnits} × {formatNumber(gensetRes.unitPrpKva, 0)} kVA
                </div>
                <div className="text-xs font-mono text-slate-600 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                  <Fuel className="w-3 h-3 shrink-0" />
                  <span>
                    {formatNumber(gensetRes.recommendedTankLiters, 0)} L ({state.genset.fuelAutonomyHours}h)
                  </span>
                </div>
              </div>
            </div>

            {/* Connector 1 */}
            <div className="col-span-1 flex flex-col items-center justify-center text-cyan-500">
              <div className="w-full h-px bg-cyan-500/60 relative">
                <ArrowRight className="w-4 h-4 absolute -right-1.5 -top-2" />
              </div>
              <span className="mt-2 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                ATS
              </span>
            </div>

            {/* Column 2: Main LV Switchboard */}
            <div className="col-span-2">
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-center">
                <Gauge className="w-4 h-4 mx-auto text-cyan-500 mb-1" />
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {t.summary.nodeSwitchboard}
                </div>
                <div className="mt-1.5 text-sm font-mono font-bold text-slate-900 dark:text-slate-50">
                  {formatNumber(gensetRes.deratedContinuousKva, 0)} kVA
                </div>
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  PF {state.genset.powerFactor} · PUE {formatNumber(pueRes.pue, 2)}
                </div>
              </div>
            </div>

            {/* Connector 2 */}
            <div className="col-span-1 flex flex-col items-center justify-center gap-12 text-slate-400">
              <div className="w-full h-px bg-cyan-500/60 relative text-cyan-500">
                <ArrowRight className="w-4 h-4 absolute -right-1.5 -top-2" />
              </div>
              <div className="w-full h-px bg-emerald-500/60 relative text-emerald-500">
                <ArrowRight className="w-4 h-4 absolute -right-1.5 -top-2" />
              </div>
            </div>

            {/* Column 3: Distribution Paths (UPS -> IT Load | Chiller Plant -> Heat Rejection) */}
            <div className="col-span-4 space-y-3">
              {/* Electrical IT Path */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <Cpu className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                    <span className="truncate">{t.summary.nodeUpsPdu}</span>
                  </div>
                  <div className="mt-1 text-sm font-mono font-bold text-slate-900 dark:text-slate-100">
                    {formatNumber(state.cooling.itLoadKw + coolingRes.electricalLossKw, 0)} kW
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Loss: {state.cooling.upsLossPct}% ({formatNumber(coolingRes.electricalLossKw, 0)} kW)
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-cyan-50/60 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/70">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-700 dark:text-cyan-300">
                    <Server className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.summary.nodeItRacks}</span>
                  </div>
                  <div className="mt-1 text-sm font-mono font-bold text-cyan-700 dark:text-cyan-300">
                    {formatNumber(state.cooling.itLoadKw, 0)} kW
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    {state.cooling.rackCount} Racks · {formatNumber(coolingRes.kwPerRack, 1)} kW/rk
                  </div>
                </div>
              </div>

              {/* Mechanical Cooling Path */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    <Snowflake className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.summary.nodeChillerPlant}</span>
                  </div>
                  <div className="mt-1 text-sm font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    {coolingRes.activeConfig.dutyUnits}+{coolingRes.activeConfig.redundantUnits} ×{' '}
                    {formatNumber(coolingRes.activeConfig.unitCapacityTr, 0)} TR
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                    {formatNumber(coolingRes.plantKwPerTr, 2)} kW/TR · {formatNumber(coolingRes.designCoolingElecKw, 0)} kW_e
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">{t.summary.nodeHeatRejection}</span>
                  </div>
                  <div className="mt-1 text-sm font-mono font-bold text-slate-900 dark:text-slate-100">
                    {formatNumber(coolingRes.totalCoolingKw, 0)} kW_th
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {formatNumber(coolingRes.totalCoolingTr, 0)} TR @ {state.cooling.ambientTempC}°C
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full Engineering Specification Schedule */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.summary.specTableTitle}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 text-start font-medium">{t.summary.colParameter}</th>
                <th className="py-2.5 text-end font-medium">{t.summary.colValue}</th>
                <th className="py-2.5 text-end font-medium">{t.summary.colStandard}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {specRows.map((row, idx) =>
                row.section ? (
                  <tr key={idx} className="bg-slate-50 dark:bg-slate-950/70">
                    <td
                      colSpan={3}
                      className="py-2.5 px-3 text-xs font-semibold text-slate-900 dark:text-slate-100"
                    >
                      {row.section}
                    </td>
                  </tr>
                ) : (
                  <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 pe-4 text-slate-700 dark:text-slate-300">{row.param}</td>
                    <td className="py-2.5 px-3 text-end font-mono font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {row.value}
                    </td>
                    <td className="py-2.5 ps-4 text-end text-xs font-mono text-slate-500 dark:text-slate-400">
                      {row.basis}
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
