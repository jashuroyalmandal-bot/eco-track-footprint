export type RegionCode = 'US' | 'EU' | 'UK' | 'IN' | 'GLOBAL';

export type TransportType =
  | 'Car'
  | 'Bike'
  | 'Bus'
  | 'Train'
  | 'Electric Vehicle'
  | 'Walking';

export type FuelType = 'Petrol' | 'Diesel' | 'Hybrid' | 'Electric' | 'None';

export type FoodCategory = 'Vegetarian' | 'Vegan' | 'Dairy' | 'Meat' | 'Seafood';

export type EnergyType = 'Electricity' | 'LPG' | 'Natural Gas';

export type EnergyUnit = 'kWh' | 'kg' | 'm3';

export type EmissionCategory = 'Transportation' | 'Food' | 'Energy';

export type BadgeKey =
  | 'green_beginner'
  | 'eco_warrior'
  | 'carbon_saver'
  | 'sustainable_champion'
  | 'zero_carbon_day';

export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  locationRegion: RegionCode;
  sustainabilityGoal?: string;
  householdSize: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TransportationLog {
  id: string;
  userId: string;
  transportType: TransportType;
  fuelType: FuelType;
  distanceKm: number;
  date: string;
  emissionFactor: number;
  co2eKg: number;
  calculationSource: string;
  assumptions: string;
  notes?: string;
  createdAt?: unknown;
}

export interface FoodLog {
  id: string;
  userId: string;
  category: FoodCategory;
  foodItem: string;
  quantityKg: number;
  servings: number;
  date: string;
  emissionFactor: number;
  co2eKg: number;
  calculationSource: string;
  assumptions: string;
  createdAt?: unknown;
}

export interface EnergyLog {
  id: string;
  userId: string;
  energyType: EnergyType;
  quantity: number;
  unit: EnergyUnit;
  region: RegionCode;
  date: string;
  emissionFactor: number;
  co2eKg: number;
  calculationSource: string;
  assumptions: string;
  createdAt?: unknown;
}

export interface EmissionRecord {
  id: string;
  userId: string;
  category: EmissionCategory;
  title: string;
  date: string;
  co2eKg: number;
  emissionFactor: number;
  calculationSource: string;
  sourceLogId: string;
  createdAt?: unknown;
}

export interface CarbonBudget {
  userId: string;
  dailyBudgetKg: number;
  monthlyBudgetKg: number;
  reductionTargetPct: number;
  warningThresholdPct: number;
  updatedAt?: unknown;
}

export interface Recommendation {
  id: string;
  userId: string;
  title: string;
  category: 'Transportation' | 'Food' | 'Energy' | 'Lifestyle';
  priority: 'High' | 'Medium' | 'Low';
  estimatedSavingsKg: number;
  rationale: string;
  actionSteps: string[];
  saved: boolean;
  createdAt?: unknown;
}

export interface Achievement {
  id: string;
  userId: string;
  badgeKey: BadgeKey;
  title: string;
  description: string;
  verifiedMetric: string;
  unlockedAt?: unknown;
}

export interface EmissionCalculationResult {
  emissionFactor: number;
  co2eKg: number;
  calculationSource: string;
  assumptions: string;
  unitLabel: string;
}

export interface AIRecommendationPayload {
  summary: string;
  highEmissionSource: string;
  weeklyPlan: string[];
  recommendations: Array<{
    title: string;
    category: 'Transportation' | 'Food' | 'Energy' | 'Lifestyle';
    priority: 'High' | 'Medium' | 'Low';
    estimatedSavingsKg: number;
    rationale: string;
    actionSteps: string[];
  }>;
}
