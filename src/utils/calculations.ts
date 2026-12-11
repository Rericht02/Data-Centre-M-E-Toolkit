import type {
  ChillerType,
  ContainmentType,
  CoolingInputs,
  CoolingResults,
  CurrencyCode,
  GensetInputs,
  GensetRedundancy,
  GensetResults,
  PueInputs,
  PueResults,
  PueStatus,
  ToolkitState,
} from '../types/engineering';

export const KW_PER_TR = 3.517;
export const BTU_PER_HR_PER_TR = 12000;
export const HOURS_PER_YEAR = 8760;
// Specific diesel consumption at ~75% load (~220 g/kWh / 0.84 kg/L ≈ 0.262 L/kWh)
export const DIESEL_L_PER_KWH = 0.265;
// Malaysian / ASEAN grid average emission factor (~0.585 tCO2e / MWh)
export const GRID_CO2_TONNES_PER_MWH = 0.585;

export const STANDARD_GENSET_KVA = [
  100, 150, 200, 250, 300, 400, 500, 625, 750, 800, 1000, 1100, 1250, 1400, 1500, 1650,
  1800, 2000, 2250, 2500, 2750, 3000, 3300, 3500, 4000,
];

export const CURRENCY_DEFAULTS: Record<
  CurrencyCode,
  { symbol: string; defaultTariff: number; maxTariff: number; step: number; decimals: number }
> = {
  MYR: { symbol: 'RM', defaultTariff: 0.42, maxTariff: 1.5, step: 0.01, decimals: 2 },
  SGD: { symbol: 'S$', defaultTariff: 0.28, maxTariff: 1.0, step: 0.01, decimals: 2 },
  IDR: { symbol: 'Rp', defaultTariff: 1480, maxTariff: 4000, step: 10, decimals: 0 },
  USD: { symbol: '$', defaultTariff: 0.11, maxTariff: 0.6, step: 0.005, decimals: 3 },
  JPY: { symbol: '¥', defaultTariff: 24.0, maxTariff: 60.0, step: 0.5, decimals: 1 },
};

export function clampSafe(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function roundUpStandardChillerTr(tr: number): number {
  if (tr <= 100) return Math.ceil(tr / 10) * 10;
  if (tr <= 500) return Math.ceil(tr / 25) * 25;
  return Math.ceil(tr / 50) * 50;
}

function pickStandardGensetKva(requiredKva: number): number {
  for (const frame of STANDARD_GENSET_KVA) {
    if (frame >= requiredKva) return frame;
  }
  return Math.ceil(requiredKva / 250) * 250;
}

const CONTAINMENT_PARAMS: Record<
  ContainmentType,
  { airMixingPct: number; kwPerTrDelta: number }
> = {
  hot_aisle: { airMixingPct: 0.0, kwPerTrDelta: -0.04 },
  cold_aisle: { airMixingPct: 0.03, kwPerTrDelta: -0.02 },
  open_room: { airMixingPct: 0.11, kwPerTrDelta: 0.08 },
};

const CHILLER_BASE_PARAMS: Record<
  ChillerType,
  { baseKwPerTrAt35C: number; tempSlopeAbove: number; tempSlopeBelow: number; minKwTr: number }
> = {
  air_cooled: {
    baseKwPerTrAt35C: 1.15,
    tempSlopeAbove: 0.026,
    tempSlopeBelow: 0.02,
    minKwTr: 0.78,
  },
  water_cooled_centrifugal: {
    baseKwPerTrAt35C: 0.78,
    tempSlopeAbove: 0.015,
    tempSlopeBelow: 0.012,
    minKwTr: 0.54,
  },
  water_cooled_mag_bearing: {
    baseKwPerTrAt35C: 0.65,
    tempSlopeAbove: 0.012,
    tempSlopeBelow: 0.01,
    minKwTr: 0.45,
  },
};

export function calculateCooling(raw: CoolingInputs): CoolingResults {
  const itLoadKw = clampSafe(raw.itLoadKw, 10, 50000);
  const rackCount = Math.max(1, Math.round(clampSafe(raw.rackCount, 1, 10000)));
  const upsLossPct = clampSafe(raw.upsLossPct, 0, 30);
  const buildingEnvelopeKw = clampSafe(raw.buildingEnvelopeKw, 0, 5000);
  const personnelCount = Math.round(clampSafe(raw.personnelCount, 0, 500));
  const safetyMarginPct = clampSafe(raw.safetyMarginPct, 0, 50);
  const ambientTempC = clampSafe(raw.ambientTempC, 10, 55);

  const containmentInfo = CONTAINMENT_PARAMS[raw.containment] ?? CONTAINMENT_PARAMS.hot_aisle;
  const chillerInfo = CHILLER_BASE_PARAMS[raw.chillerType] ?? CHILLER_BASE_PARAMS.water_cooled_mag_bearing;

  // Component heat loads (kW Thermal)
  const itHeatKw = itLoadKw;
  const electricalLossKw = itLoadKw * (upsLossPct / 100);
  const buildingHeatKw = buildingEnvelopeKw;
  // ASHRAE typical light activity: 0.075 kW sensible + 0.055 kW latent = 0.13 kW/person
  const personnelSensibleKw = personnelCount * 0.075;
  const personnelLatentKw = personnelCount * 0.055;
  const personnelHeatKw = personnelSensibleKw + personnelLatentKw;
  const containmentOverheadKw = itLoadKw * containmentInfo.airMixingPct;

  const netHeatLoadKw =
    itHeatKw + electricalLossKw + buildingHeatKw + personnelHeatKw + containmentOverheadKw;
  const safetyMarginKw = netHeatLoadKw * (safetyMarginPct / 100);
  const totalCoolingKw = netHeatLoadKw + safetyMarginKw;

  // Sensible vs Latent split
  const buildingLatentKw = buildingHeatKw * 0.15;
  const buildingSensibleKw = buildingHeatKw * 0.85;
  const baseLatentKw = buildingLatentKw + personnelLatentKw;
  const baseSensibleKw =
    itHeatKw + electricalLossKw + buildingSensibleKw + personnelSensibleKw + containmentOverheadKw;

  const marginMultiplier = 1 + safetyMarginPct / 100;
  const sensibleLoadKw = baseSensibleKw * marginMultiplier;
  const latentLoadKw = baseLatentKw * marginMultiplier;
  const sensibleHeatRatio =
    totalCoolingKw > 0 ? Math.min(1, sensibleLoadKw / totalCoolingKw) : 0.96;

  const totalCoolingTr = totalCoolingKw / KW_PER_TR;
  const netCoolingTr = netHeatLoadKw / KW_PER_TR;
  const kwPerRack = itLoadKw / rackCount;

  // Plant efficiency kW/TR (includes chiller + primary/secondary pumps + cooling tower / condenser fans)
  const deltaT = ambientTempC - 35;
  const tempAdjustment =
    deltaT >= 0 ? deltaT * chillerInfo.tempSlopeAbove : deltaT * chillerInfo.tempSlopeBelow;
  const plantKwPerTr = Math.max(
    chillerInfo.minKwTr,
    chillerInfo.baseKwPerTrAt35C + tempAdjustment + containmentInfo.kwPerTrDelta
  );

  const cop = KW_PER_TR / plantKwPerTr;
  const eer = (BTU_PER_HR_PER_TR / 1000) / plantKwPerTr;

  // Electrical power draw of cooling plant
  const designCoolingElecKw = totalCoolingTr * plantKwPerTr;
  const operatingCoolingElecKw = netCoolingTr * plantKwPerTr;

  // Optimal duty unit count: target ~150-500 TR per chiller where possible
  let dutyUnits = 2;
  if (totalCoolingTr <= 180) {
    dutyUnits = 1;
  } else if (totalCoolingTr <= 700) {
    dutyUnits = 2;
  } else if (totalCoolingTr <= 1500) {
    dutyUnits = 3;
  } else if (totalCoolingTr <= 3000) {
    dutyUnits = 4;
  } else {
    dutyUnits = Math.max(4, Math.ceil(totalCoolingTr / 800));
  }

  const unitCapacityTr = roundUpStandardChillerTr(totalCoolingTr / dutyUnits);
  const unitCapacityKw = unitCapacityTr * KW_PER_TR;

  const nPlus1Config = {
    dutyUnits,
    redundantUnits: 1,
    totalUnits: dutyUnits + 1,
    unitCapacityTr,
    unitCapacityKw,
    totalInstalledTr: unitCapacityTr * (dutyUnits + 1),
  };

  const twoNConfig = {
    dutyUnits,
    redundantUnits: dutyUnits,
    totalUnits: dutyUnits * 2,
    unitCapacityTr,
    unitCapacityKw,
    totalInstalledTr: unitCapacityTr * dutyUnits * 2,
  };

  const activeConfig =
    raw.chillerRedundancy === '2N'
      ? { topology: '2N' as const, ...twoNConfig }
      : { topology: 'N+1' as const, ...nPlus1Config };

  return {
    itHeatKw,
    electricalLossKw,
    buildingHeatKw,
    personnelHeatKw,
    containmentOverheadKw,
    netHeatLoadKw,
    safetyMarginKw,
    totalCoolingKw,
    sensibleLoadKw,
    latentLoadKw,
    sensibleHeatRatio,
    totalCoolingTr,
    netCoolingTr,
    kwPerRack,
    plantKwPerTr,
    cop,
    eer,
    designCoolingElecKw,
    operatingCoolingElecKw,
    nPlus1Config,
    twoNConfig,
    activeConfig,
  };
}

function getRedundantUnitCount(dutyUnits: number, redundancy: GensetRedundancy): number {
  switch (redundancy) {
    case 'N':
      return 0;
    case 'N+1':
      return 1;
    case '2N':
      return dutyUnits;
    case '2N+1':
      return dutyUnits + 1;
    default:
      return 1;
  }
}

export function calculateGenset(raw: GensetInputs): GensetResults {
  const criticalItKw = clampSafe(raw.criticalItKw, 10, 50000);
  const mechCoolingKw = clampSafe(raw.mechCoolingKw, 0, 30000);
  const auxLoadKw = clampSafe(raw.auxLoadKw, 0, 10000);
  const powerFactor = clampSafe(raw.powerFactor, 0.7, 1.0);
  const stepLoadPct = clampSafe(raw.stepLoadPct, 0, 50);
  const altitudeM = clampSafe(raw.altitudeM, 0, 4000);
  const roomTempC = clampSafe(raw.roomTempC, 10, 60);
  const fuelAutonomyHours = clampSafe(raw.fuelAutonomyHours, 1, 240);
  const fuelLoadFactorPct = clampSafe(raw.fuelLoadFactorPct, 30, 100);

  const runningDemandKw = criticalItKw + mechCoolingKw + auxLoadKw;
  const runningDemandKva = runningDemandKw / powerFactor;
  const startingSurgeKw = mechCoolingKw * (stepLoadPct / 100);
  const siteRequiredKw = runningDemandKw + startingSurgeKw;

  // ISO 8528-1 / ISO 3046 standard site derating
  // Altitude: 1% per 100m above 1000m ASL
  const altitudeDeratePct = altitudeM > 1000 ? ((altitudeM - 1000) / 100) * 1.0 : 0;
  // Ambient intake temp: 2% per 5°C (0.4%/°C) above 25°C reference
  const tempDeratePct = roomTempC > 25 ? (roomTempC - 25) * 0.4 : 0;

  const combinedDerateFactor = Math.max(0.5, 1 - (altitudeDeratePct + tempDeratePct) / 100);
  const totalDeratePct = (1 - combinedDerateFactor) * 100;

  const deratedContinuousKw = siteRequiredKw / combinedDerateFactor;
  const deratedContinuousKva = deratedContinuousKw / powerFactor;

  // Determine optimal duty genset count (keep each unit typically <= 2500 kVA for Tier III/IV practicality)
  let dutyUnits = 1;
  if (deratedContinuousKva <= 1600) {
    dutyUnits = 1;
  } else if (deratedContinuousKva <= 4500) {
    dutyUnits = 2;
  } else if (deratedContinuousKva <= 7500) {
    dutyUnits = 3;
  } else {
    dutyUnits = Math.ceil(deratedContinuousKva / 2500);
  }

  const requiredPrpKvaPerUnit = deratedContinuousKva / dutyUnits;
  const unitPrpKva = pickStandardGensetKva(requiredPrpKvaPerUnit);
  const unitPrpKw = unitPrpKva * powerFactor;

  // ISO 8528: Emergency Standby Power (ESP) is typically 110% of Prime Power (PRP)
  const unitEspKva = Math.round(unitPrpKva * 1.1);
  const unitEspKw = unitEspKva * powerFactor;

  const redundantUnits = getRedundantUnitCount(dutyUnits, raw.redundancy);
  const totalUnits = dutyUnits + redundantUnits;

  const totalDutyPrpKva = unitPrpKva * dutyUnits;
  const totalInstalledPrpKva = unitPrpKva * totalUnits;
  const totalInstalledEspKva = unitEspKva * totalUnits;

  // Fuel consumption calculations
  // 1) At actual running electrical load (kW)
  const fuelBurnAtDesignLoadLph = runningDemandKw * DIESEL_L_PER_KWH;
  // 2) At specified average load factor (default 75%) of total duty PRP kW capacity
  const dutyPrpKwTotal = unitPrpKw * dutyUnits;
  const fuelBurnAtTargetFactorLph =
    dutyPrpKwTotal * (fuelLoadFactorPct / 100) * DIESEL_L_PER_KWH;

  // Use the conservative (higher) burn rate or standard 75% PRP basis for tank sizing
  const sizingBurnRateLph = Math.max(fuelBurnAtDesignLoadLph, fuelBurnAtTargetFactorLph);
  const netFuelVolumeLiters = sizingBurnRateLph * fuelAutonomyHours;
  // Add 10% tank unusable heel & thermal expansion ullage margin (NFPA 30)
  const recommendedTankLiters = Math.ceil((netFuelVolumeLiters * 1.1) / 100) * 100;

  const autonomyScenarios = [12, 24, 48, 72].map((hours) => {
    const netLiters = Math.round(sizingBurnRateLph * hours);
    const tankLiters = Math.ceil((netLiters * 1.1) / 100) * 100;
    return { hours, netLiters, tankLiters };
  });

  return {
    runningDemandKw,
    runningDemandKva,
    startingSurgeKw,
    siteRequiredKw,
    altitudeDeratePct,
    tempDeratePct,
    combinedDerateFactor,
    totalDeratePct,
    deratedContinuousKw,
    deratedContinuousKva,
    dutyUnits,
    redundantUnits,
    totalUnits,
    unitPrpKw,
    unitPrpKva,
    unitEspKw,
    unitEspKva,
    totalDutyPrpKva,
    totalInstalledPrpKva,
    totalInstalledEspKva,
    fuelBurnAtDesignLoadLph,
    fuelBurnAtTargetFactorLph,
    netFuelVolumeLiters,
    recommendedTankLiters,
    autonomyScenarios,
  };
}

export function calculatePue(raw: PueInputs): PueResults {
  const itPowerKw = clampSafe(raw.itPowerKw, 1, 100000);
  const coolingPowerKw = clampSafe(raw.coolingPowerKw, 0, 100000);
  const powerLossKw = clampSafe(raw.powerLossKw, 0, 50000);
  const miscFacilityKw = clampSafe(raw.miscFacilityKw, 0, 20000);
  const tariffPerKwh = clampSafe(raw.tariffPerKwh, 0, 100000);

  const nonItOverheadKw = coolingPowerKw + powerLossKw + miscFacilityKw;
  const totalFacilityKw = itPowerKw + nonItOverheadKw;

  const pue = totalFacilityKw / itPowerKw;
  const dciePct = (itPowerKw / totalFacilityKw) * 100;

  let status: PueStatus = 'modern_standard';
  if (pue < 1.3) {
    status = 'ultra_efficient';
  } else if (pue <= 1.5) {
    status = 'modern_standard';
  } else {
    status = 'needs_optimization';
  }

  const annualTotalMwh = (totalFacilityKw * HOURS_PER_YEAR) / 1000;
  const annualItMwh = (itPowerKw * HOURS_PER_YEAR) / 1000;
  const annualCoolingMwh = (coolingPowerKw * HOURS_PER_YEAR) / 1000;
  const annualPowerLossMwh = (powerLossKw * HOURS_PER_YEAR) / 1000;
  const annualMiscMwh = (miscFacilityKw * HOURS_PER_YEAR) / 1000;

  const annualTotalCost = totalFacilityKw * HOURS_PER_YEAR * tariffPerKwh;
  const annualItCost = itPowerKw * HOURS_PER_YEAR * tariffPerKwh;
  const annualOverheadCost = nonItOverheadKw * HOURS_PER_YEAR * tariffPerKwh;

  // Potential annual savings if PUE is optimized to 1.25
  const targetFacilityKw = itPowerKw * 1.25;
  const potentialAnnualSavingsAt125 =
    totalFacilityKw > targetFacilityKw
      ? (totalFacilityKw - targetFacilityKw) * HOURS_PER_YEAR * tariffPerKwh
      : 0;

  const estimatedAnnualCo2Tonnes = annualTotalMwh * GRID_CO2_TONNES_PER_MWH;

  return {
    totalFacilityKw,
    nonItOverheadKw,
    pue,
    dciePct,
    status,
    annualTotalMwh,
    annualItMwh,
    annualCoolingMwh,
    annualPowerLossMwh,
    annualMiscMwh,
    annualTotalCost,
    annualItCost,
    annualOverheadCost,
    potentialAnnualSavingsAt125,
    estimatedAnnualCo2Tonnes,
  };
}

export function createDefaultState(): ToolkitState {
  const cooling: CoolingInputs = {
    itLoadKw: 500,
    rackCount: 80,
    containment: 'hot_aisle',
    upsLossPct: 6.5,
    buildingEnvelopeKw: 22,
    personnelCount: 4,
    safetyMarginPct: 15,
    chillerType: 'water_cooled_centrifugal',
    ambientTempC: 35,
    chillerRedundancy: 'N+1',
  };

  const cRes = calculateCooling(cooling);

  const genset: GensetInputs = {
    criticalItKw: 500,
    mechCoolingKw: Math.round(cRes.designCoolingElecKw),
    auxLoadKw: 35,
    powerFactor: 0.8,
    stepLoadPct: 15,
    altitudeM: 50,
    roomTempC: 40,
    fuelAutonomyHours: 24,
    redundancy: 'N+1',
    fuelLoadFactorPct: 75,
  };

  const pue: PueInputs = {
    itPowerKw: 500,
    coolingPowerKw: Math.round(cRes.operatingCoolingElecKw),
    powerLossKw: Math.round(cRes.electricalLossKw),
    miscFacilityKw: 18,
    currency: 'MYR',
    tariffPerKwh: CURRENCY_DEFAULTS.MYR.defaultTariff,
  };

  return {
    meta: {
      projectName: 'Fasiliti Pusat Data Baru 500 kW',
      location: 'Kuala Lumpur, Malaysia',
      tierStandard: 'Tier III (Concurrently Maintainable)',
    },
    cooling,
    genset,
    pue,
  };
}

export function createCyberjayaPreset(): ToolkitState {
  const cooling: CoolingInputs = {
    itLoadKw: 1000,
    rackCount: 140,
    containment: 'hot_aisle',
    upsLossPct: 6.0,
    buildingEnvelopeKw: 42,
    personnelCount: 6,
    safetyMarginPct: 15,
    chillerType: 'water_cooled_mag_bearing',
    ambientTempC: 35,
    chillerRedundancy: 'N+1',
  };

  const cRes = calculateCooling(cooling);

  const genset: GensetInputs = {
    criticalItKw: 1000,
    mechCoolingKw: Math.round(cRes.designCoolingElecKw),
    auxLoadKw: 65,
    powerFactor: 0.8,
    stepLoadPct: 15,
    altitudeM: 45,
    roomTempC: 40,
    fuelAutonomyHours: 48,
    redundancy: 'N+1',
    fuelLoadFactorPct: 75,
  };

  const pue: PueInputs = {
    itPowerKw: 1000,
    coolingPowerKw: Math.round(cRes.operatingCoolingElecKw),
    powerLossKw: Math.round(cRes.electricalLossKw),
    miscFacilityKw: 32,
    currency: 'MYR',
    tariffPerKwh: 0.42,
  };

  return {
    meta: {
      projectName: '1 MW Tier III Data Centre — Cyberjaya Flagship',
      location: 'Cyberjaya, Selangor, Malaysia (35°C Tropical)',
      tierStandard: 'Uptime Institute Tier III (N+1 Concurrently Maintainable)',
    },
    cooling,
    genset,
    pue,
  };
}

export function formatNumber(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return '0';
  return val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCurrency(val: number, currency: CurrencyCode): string {
  const info = CURRENCY_DEFAULTS[currency];
  const rounded = currency === 'IDR' || currency === 'JPY' ? Math.round(val) : val;
  const formatted = rounded.toLocaleString('en-US', {
    minimumFractionDigits: currency === 'IDR' || currency === 'JPY' ? 0 : 0,
    maximumFractionDigits: currency === 'IDR' || currency === 'JPY' ? 0 : 0,
  });
  return `${info.symbol} ${formatted}`;
}
