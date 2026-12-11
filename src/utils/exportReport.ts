import type { TranslationStrings } from '../i18n/translations';
import type {
  CoolingResults,
  GensetResults,
  PueResults,
  ToolkitState,
} from '../types/engineering';
import { formatCurrency, formatNumber } from './calculations';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportEngineeringCsv(
  state: ToolkitState,
  coolingRes: CoolingResults,
  gensetRes: GensetResults,
  pueRes: PueResults,
  t: TranslationStrings
): void {
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const rows: (string | number)[][] = [
    [t.appTitle, t.appSubtitle, nowStr],
    [t.summary.projectName, state.meta.projectName, state.meta.tierStandard],
    [t.summary.location, state.meta.location, ''],
    [],
    [t.summary.colParameter, t.summary.colValue, t.summary.colStandard],

    // Section 1: Cooling
    [t.summary.sectionThermal, '', ''],
    [t.cooling.itLoad, `${formatNumber(state.cooling.itLoadKw, 1)} kW`, `${state.cooling.rackCount} ${t.common.racks} (${formatNumber(coolingRes.kwPerRack, 2)} ${t.common.perRack})`],
    [t.cooling.totalCoolingLoad, `${formatNumber(coolingRes.totalCoolingKw, 1)} kW Thermal / ${formatNumber(coolingRes.totalCoolingTr, 1)} TR`, t.cooling.formulaTr],
    [t.cooling.sensibleHeat, `${formatNumber(coolingRes.sensibleLoadKw, 1)} kW`, `SHR ${formatNumber(coolingRes.sensibleHeatRatio, 3)}`],
    [t.cooling.latentHeat, `${formatNumber(coolingRes.latentLoadKw, 1)} kW`, 'ASHRAE'],
    [t.cooling.plantEfficiency, `${formatNumber(coolingRes.plantKwPerTr, 2)} kW/TR`, `COP ${formatNumber(coolingRes.cop, 2)} / EER ${formatNumber(coolingRes.eer, 1)}`],
    [t.cooling.coolingElecDesign, `${formatNumber(coolingRes.designCoolingElecKw, 1)} kW`, `${state.cooling.ambientTempC}°C`],
    [t.cooling.chillerConfigTitle, `${coolingRes.activeConfig.dutyUnits}+${coolingRes.activeConfig.redundantUnits} (${coolingRes.activeConfig.topology}) x ${coolingRes.activeConfig.unitCapacityTr} TR`, `${t.cooling.chillerTotalInstalled}: ${coolingRes.activeConfig.totalInstalledTr} TR`],

    // Section 2: Genset
    [],
    [t.summary.sectionElectrical, '', ''],
    [t.genset.criticalItLoad, `${formatNumber(state.genset.criticalItKw, 1)} kW`, `cos φ = ${state.genset.powerFactor}`],
    [t.genset.mechCoolingLoad, `${formatNumber(state.genset.mechCoolingKw, 1)} kW`, `+${state.genset.stepLoadPct}% surge`],
    [t.genset.deratingFactor, `${formatNumber(gensetRes.combinedDerateFactor, 3)} (-${formatNumber(gensetRes.totalDeratePct, 1)}%)`, `${state.genset.altitudeM}m ASL / ${state.genset.roomTempC}°C`],
    [t.genset.continuousRequired, `${formatNumber(gensetRes.deratedContinuousKw, 1)} kW / ${formatNumber(gensetRes.deratedContinuousKva, 1)} kVA`, 'ISO 8528-1'],
    [t.genset.prpLabel, `${gensetRes.unitPrpKva} kVA (${formatNumber(gensetRes.unitPrpKw, 0)} kW) / unit`, `${gensetRes.dutyUnits}+${gensetRes.redundantUnits} (${state.genset.redundancy})`],
    [t.genset.espLabel, `${gensetRes.unitEspKva} kVA (${formatNumber(gensetRes.unitEspKw, 0)} kW) / unit`, `Total Installed ESP: ${formatNumber(gensetRes.totalInstalledEspKva, 0)} kVA`],
    [t.genset.fuelBurnRate, `${formatNumber(gensetRes.fuelBurnAtTargetFactorLph, 1)} L/hr`, `${state.genset.fuelLoadFactorPct}% PRP load`],
    [t.genset.recommendedTank, `${formatNumber(gensetRes.recommendedTankLiters, 0)} ${t.common.liters}`, `${state.genset.fuelAutonomyHours} ${t.common.hours} (+10% NFPA 30 margin)`],

    // Section 3: PUE
    [],
    [t.summary.sectionEnergy, '', ''],
    [t.pue.totalFacilityPower, `${formatNumber(pueRes.totalFacilityKw, 1)} kW`, `IT: ${formatNumber(state.pue.itPowerKw, 1)} kW`],
    [t.pue.pueScore, formatNumber(pueRes.pue, 2), `DCiE ${formatNumber(pueRes.dciePct, 1)}%`],
    [t.pue.annualEnergy, `${formatNumber(pueRes.annualTotalMwh, 1)} ${t.pue.mwhPerYear}`, `CO2: ${formatNumber(pueRes.estimatedAnnualCo2Tonnes, 0)} ${t.pue.tonnesPerYear}`],
    [t.pue.annualCost, formatCurrency(pueRes.annualTotalCost, state.pue.currency), `${state.pue.tariffPerKwh} ${state.pue.currency}/kWh`],
    [t.pue.annualSavingsTitle, formatCurrency(pueRes.potentialAnnualSavingsAt125, state.pue.currency), 'Target PUE 1.25'],
  ];

  // Add UTF-8 BOM for proper Mandarin, Japanese, and Arabic rendering in Excel
  const csvContent = '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = state.meta.projectName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'dc-me-report';
  link.href = url;
  link.download = `${slug}-2026.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
