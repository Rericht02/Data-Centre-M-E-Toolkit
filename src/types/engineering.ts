export type LanguageCode = 'ms' | 'en' | 'id' | 'zh' | 'ja' | 'ar';

export type ModuleTab = 'cooling' | 'genset' | 'pue' | 'summary';

export type ContainmentType = 'hot_aisle' | 'cold_aisle' | 'open_room';

export type ChillerType = 'air_cooled' | 'water_cooled_centrifugal' | 'water_cooled_mag_bearing';

export type ChillerRedundancy = 'N+1' | '2N';

export type GensetRedundancy = 'N' | 'N+1' | '2N' | '2N+1';

export type CurrencyCode = 'MYR' | 'SGD' | 'IDR' | 'USD' | 'JPY';

export interface CoolingInputs {
  itLoadKw: number;
  rackCount: number;
  containment: ContainmentType;
  upsLossPct: number;
  buildingEnvelopeKw: number;
  personnelCount: number;
  safetyMarginPct: number;
  chillerType: ChillerType;
  ambientTempC: number;
  chillerRedundancy: ChillerRedundancy;
}

export interface CoolingResults {
  itHeatKw: number;
  electricalLossKw: number;
  buildingHeatKw: number;
  personnelHeatKw: number;
  containmentOverheadKw: number;
  netHeatLoadKw: number;
  safetyMarginKw: number;
  totalCoolingKw: number;
  sensibleLoadKw: number;
  latentLoadKw: number;
  sensibleHeatRatio: number;
  totalCoolingTr: number;
  netCoolingTr: number;
  kwPerRack: number;
  plantKwPerTr: number;
  cop: number;
  eer: number;
  designCoolingElecKw: number;
  operatingCoolingElecKw: number;
  nPlus1Config: {
    dutyUnits: number;
    redundantUnits: number;
    totalUnits: number;
    unitCapacityTr: number;
    unitCapacityKw: number;
    totalInstalledTr: number;
  };
  twoNConfig: {
    dutyUnits: number;
    redundantUnits: number;
    totalUnits: number;
    unitCapacityTr: number;
    unitCapacityKw: number;
    totalInstalledTr: number;
  };
  activeConfig: {
    topology: ChillerRedundancy;
    dutyUnits: number;
    redundantUnits: number;
    totalUnits: number;
    unitCapacityTr: number;
    unitCapacityKw: number;
    totalInstalledTr: number;
  };
}

export interface GensetInputs {
  criticalItKw: number;
  mechCoolingKw: number;
  auxLoadKw: number;
  powerFactor: number;
  stepLoadPct: number;
  altitudeM: number;
  roomTempC: number;
  fuelAutonomyHours: number;
  redundancy: GensetRedundancy;
  fuelLoadFactorPct: number;
}

export interface GensetResults {
  runningDemandKw: number;
  runningDemandKva: number;
  startingSurgeKw: number;
  siteRequiredKw: number;
  altitudeDeratePct: number;
  tempDeratePct: number;
  combinedDerateFactor: number;
  totalDeratePct: number;
  deratedContinuousKw: number;
  deratedContinuousKva: number;
  dutyUnits: number;
  redundantUnits: number;
  totalUnits: number;
  unitPrpKw: number;
  unitPrpKva: number;
  unitEspKw: number;
  unitEspKva: number;
  totalDutyPrpKva: number;
  totalInstalledPrpKva: number;
  totalInstalledEspKva: number;
  fuelBurnAtDesignLoadLph: number;
  fuelBurnAtTargetFactorLph: number;
  netFuelVolumeLiters: number;
  recommendedTankLiters: number;
  autonomyScenarios: {
    hours: number;
    netLiters: number;
    tankLiters: number;
  }[];
}

export interface PueInputs {
  itPowerKw: number;
  coolingPowerKw: number;
  powerLossKw: number;
  miscFacilityKw: number;
  currency: CurrencyCode;
  tariffPerKwh: number;
}

export type PueStatus = 'ultra_efficient' | 'modern_standard' | 'needs_optimization';

export interface PueResults {
  totalFacilityKw: number;
  nonItOverheadKw: number;
  pue: number;
  dciePct: number;
  status: PueStatus;
  annualTotalMwh: number;
  annualItMwh: number;
  annualCoolingMwh: number;
  annualPowerLossMwh: number;
  annualMiscMwh: number;
  annualTotalCost: number;
  annualItCost: number;
  annualOverheadCost: number;
  potentialAnnualSavingsAt125: number;
  estimatedAnnualCo2Tonnes: number;
}

export interface ProjectMeta {
  projectName: string;
  location: string;
  tierStandard: string;
}

export interface ToolkitState {
  meta: ProjectMeta;
  cooling: CoolingInputs;
  genset: GensetInputs;
  pue: PueInputs;
}
