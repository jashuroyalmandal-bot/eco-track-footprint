import type {
  BadgeKey,
  EmissionCalculationResult,
  EnergyType,
  EnergyUnit,
  FoodCategory,
  FuelType,
  RegionCode,
  TransportType,
} from './carbonTypes.ts';

export const TRANSPORT_FACTORS: Record<
  TransportType,
  Partial<Record<FuelType, { factor: number; note: string }>>
> = {
  Car: {
    Petrol: { factor: 0.192, note: 'Medium petrol passenger car (DEFRA illustrative avg, 1 passenger).' },
    Diesel: { factor: 0.171, note: 'Medium diesel passenger car (DEFRA illustrative avg, 1 passenger).' },
    Hybrid: { factor: 0.109, note: 'Full hybrid passenger car (DEFRA illustrative avg).' },
    Electric: { factor: 0.053, note: 'Battery electric car using average grid electricity.' },
  },
  'Electric Vehicle': {
    Electric: { factor: 0.047, note: 'Dedicated BEV lifecycle electricity estimate (grid-weighted).' },
  },
  Bus: {
    Diesel: { factor: 0.105, note: 'Local diesel city bus per passenger-km (average occupancy).' },
    Hybrid: { factor: 0.078, note: 'Hybrid transit bus per passenger-km.' },
    Electric: { factor: 0.038, note: 'Electric transit bus per passenger-km.' },
    Petrol: { factor: 0.115, note: 'Petrol minibus/shuttle per passenger-km.' },
    None: { factor: 0.105, note: 'Standard regional transit bus factor per passenger-km.' },
  },
  Train: {
    Electric: { factor: 0.035, note: 'National electric rail per passenger-km.' },
    Diesel: { factor: 0.065, note: 'Regional diesel rail per passenger-km.' },
    None: { factor: 0.041, note: 'Standard commuter rail average per passenger-km.' },
  },
  Bike: {
    None: { factor: 0.0, note: 'Human-powered cycling; zero direct tailpipe emissions.' },
  },
  Walking: {
    None: { factor: 0.0, note: 'Zero-emission active travel.' },
  },
};

export interface FoodPreset {
  item: string;
  category: FoodCategory;
  factorPerKg: number;
  defaultServingKg: number;
  note: string;
}

export const FOOD_PRESETS: FoodPreset[] = [
  { item: 'Beef Steak / Burger', category: 'Meat', factorPerKg: 27.0, defaultServingKg: 0.2, note: 'Global lifecycle average for beef (Poore & Nemecek 2018 illustrative factor).' },
  { item: 'Lamb / Mutton', category: 'Meat', factorPerKg: 24.0, defaultServingKg: 0.2, note: 'Global lifecycle average for lamb.' },
  { item: 'Pork Chop / Bacon', category: 'Meat', factorPerKg: 12.1, defaultServingKg: 0.18, note: 'Global lifecycle average for pork.' },
  { item: 'Chicken / Poultry', category: 'Meat', factorPerKg: 6.9, defaultServingKg: 0.2, note: 'Global lifecycle average for poultry meat.' },
  { item: 'Shrimp / Prawns', category: 'Seafood', factorPerKg: 18.0, defaultServingKg: 0.18, note: 'Farmed crustaceans lifecycle estimate.' },
  { item: 'Salmon (Farmed)', category: 'Seafood', factorPerKg: 11.9, defaultServingKg: 0.18, note: 'Farmed finfish lifecycle estimate.' },
  { item: 'White Fish / Cod', category: 'Seafood', factorPerKg: 5.4, defaultServingKg: 0.18, note: 'Wild-caught white fish estimate.' },
  { item: 'Hard Cheese', category: 'Dairy', factorPerKg: 21.2, defaultServingKg: 0.06, note: 'Dairy cheese lifecycle estimate.' },
  { item: 'Dairy Milk / Latte', category: 'Dairy', factorPerKg: 3.2, defaultServingKg: 0.25, note: 'Cow milk lifecycle estimate per kg/L.' },
  { item: 'Yogurt / Paneer', category: 'Dairy', factorPerKg: 3.8, defaultServingKg: 0.15, note: 'Cultured dairy estimate.' },
  { item: 'Eggs (Free Range)', category: 'Vegetarian', factorPerKg: 4.7, defaultServingKg: 0.12, note: '2 large eggs (~120g) lifecycle estimate.' },
  { item: 'Rice Bowl', category: 'Vegetarian', factorPerKg: 4.0, defaultServingKg: 0.25, note: 'Paddy rice lifecycle estimate.' },
  { item: 'Vegetarian Pasta / Grain', category: 'Vegetarian', factorPerKg: 1.6, defaultServingKg: 0.3, note: 'Wheat & tomato vegetarian meal estimate.' },
  { item: 'Tofu & Stir-Fry', category: 'Vegan', factorPerKg: 2.0, defaultServingKg: 0.25, note: 'Soybean curd and seasonal vegetables.' },
  { item: 'Lentil Curry / Dal', category: 'Vegan', factorPerKg: 0.9, defaultServingKg: 0.3, note: 'Low-emission legume protein meal.' },
  { item: 'Oats & Plant Milk', category: 'Vegan', factorPerKg: 0.8, defaultServingKg: 0.25, note: 'Whole grain oats with soy/oat milk.' },
  { item: 'Fresh Salad & Fruit', category: 'Vegan', factorPerKg: 0.6, defaultServingKg: 0.3, note: 'Field-grown seasonal produce estimate.' },
];

export const FOOD_CATEGORY_FALLBACK_FACTORS: Record<FoodCategory, number> = {
  Meat: 15.5,
  Seafood: 9.5,
  Dairy: 6.5,
  Vegetarian: 2.1,
  Vegan: 1.1,
};

export const ELECTRICITY_GRID_FACTORS: Record<RegionCode, { factor: number; label: string }> = {
  US: { factor: 0.386, label: 'US EPA eGRID national average (0.386 kg CO2e/kWh)' },
  EU: { factor: 0.238, label: 'EU-27 electricity grid mix estimate (0.238 kg CO2e/kWh)' },
  UK: { factor: 0.207, label: 'UK DESNZ grid electricity factor (0.207 kg CO2e/kWh)' },
  IN: { factor: 0.708, label: 'India CEA grid electricity factor (0.708 kg CO2e/kWh)' },
  GLOBAL: { factor: 0.475, label: 'IEA global average grid factor (0.475 kg CO2e/kWh)' },
};

export const FUEL_ENERGY_FACTORS: Record<Exclude<EnergyType, 'Electricity'>, { unit: EnergyUnit; factor: number; label: string }> = {
  LPG: {
    unit: 'kg',
    factor: 2.983,
    label: 'IPCC stationary combustion estimate for LPG (2.983 kg CO2e/kg)',
  },
  'Natural Gas': {
    unit: 'm3',
    factor: 2.02,
    label: 'DEFRA/IPCC natural gas combustion factor (2.020 kg CO2e/m3)',
  },
};

export function calculateTransportEmissionLocal(
  transportType: TransportType,
  fuelType: FuelType,
  distanceKm: number
): EmissionCalculationResult {
  const modeMap = TRANSPORT_FACTORS[transportType];
  const entry =
    modeMap[fuelType] ??
    Object.values(modeMap)[0] ?? { factor: 0.15, note: 'Default transport estimate.' };

  const co2eKg = Number((distanceKm * entry.factor).toFixed(3));
  return {
    emissionFactor: entry.factor,
    co2eKg,
    calculationSource: 'EcoTrack Configurable Factor Dataset (DEFRA/EPA Reference)',
    assumptions: `Estimate based on ${distanceKm} km via ${transportType} (${fuelType}). ${entry.note}`,
    unitLabel: 'kg CO2e/km',
  };
}

export function calculateFoodEmissionLocal(
  category: FoodCategory,
  foodItem: string,
  quantityKg: number
): EmissionCalculationResult {
  const matched = FOOD_PRESETS.find(
    (p) => p.item.toLowerCase() === foodItem.trim().toLowerCase() && p.category === category
  );
  const factor = matched ? matched.factorPerKg : FOOD_CATEGORY_FALLBACK_FACTORS[category];
  const note = matched
    ? matched.note
    : `Category-level illustrative lifecycle factor for ${category} items.`;
  const co2eKg = Number((quantityKg * factor).toFixed(3));

  return {
    emissionFactor: factor,
    co2eKg,
    calculationSource: 'EcoTrack Food Lifecycle Dataset (Poore & Nemecek Reference)',
    assumptions: `Estimate for ${quantityKg.toFixed(2)} kg of ${foodItem} (${category}). ${note}`,
    unitLabel: 'kg CO2e/kg',
  };
}

export function calculateEnergyEmissionLocal(
  energyType: EnergyType,
  quantity: number,
  region: RegionCode
): EmissionCalculationResult {
  if (energyType === 'Electricity') {
    const grid = ELECTRICITY_GRID_FACTORS[region] ?? ELECTRICITY_GRID_FACTORS.GLOBAL;
    const co2eKg = Number((quantity * grid.factor).toFixed(3));
    return {
      emissionFactor: grid.factor,
      co2eKg,
      calculationSource: `EcoTrack Regional Grid Dataset (${region})`,
      assumptions: `Estimate for ${quantity} kWh in ${region}. ${grid.label}.`,
      unitLabel: 'kg CO2e/kWh',
    };
  }

  const fuel = FUEL_ENERGY_FACTORS[energyType];
  const co2eKg = Number((quantity * fuel.factor).toFixed(3));
  return {
    emissionFactor: fuel.factor,
    co2eKg,
    calculationSource: 'EcoTrack Household Fuel Dataset (IPCC/DEFRA Reference)',
    assumptions: `Estimate for ${quantity} ${fuel.unit} of ${energyType}. ${fuel.label}.`,
    unitLabel: `kg CO2e/${fuel.unit}`,
  };
}

export interface BadgeCatalogItem {
  badgeKey: BadgeKey;
  title: string;
  description: string;
  criteriaLabel: string;
}

export const BADGE_CATALOG: BadgeCatalogItem[] = [
  {
    badgeKey: 'green_beginner',
    title: 'Green Beginner',
    description: 'Established baseline carbon tracking by logging your first 3 verified activities.',
    criteriaLabel: '3+ logged activities',
  },
  {
    badgeKey: 'eco_warrior',
    title: 'Eco Warrior',
    description: 'Committed to active zero-emission mobility across 5 or more walking or cycling trips.',
    criteriaLabel: '5+ Walking or Bike trips',
  },
  {
    badgeKey: 'carbon_saver',
    title: 'Carbon Saver',
    description: 'Stayed strictly within your personal daily CO2e allowance on at least 3 distinct logged days.',
    criteriaLabel: '3+ days under daily budget',
  },
  {
    badgeKey: 'sustainable_champion',
    title: 'Sustainable Champion',
    description: 'Maintained 10+ total logs with at least 50% plant-forward (Vegan or Vegetarian) meals.',
    criteriaLabel: '10+ logs & >=50% plant meals',
  },
  {
    badgeKey: 'zero_carbon_day',
    title: 'Zero Carbon Day',
    description: 'Achieved a logged day with zero fossil transport emissions and total daily footprint <= 2.0 kg CO2e.',
    criteriaLabel: 'Logged day <= 2.0 kg CO2e',
  },
];
