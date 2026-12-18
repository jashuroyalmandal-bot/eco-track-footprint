import React, { useMemo, useState } from 'react';
import { Info, Plus, Trash2, Zap } from 'lucide-react';
import { ReliableImage } from '../components/ReliableImage.tsx';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';
import type { EnergyType, EnergyUnit, RegionCode } from '../shared/carbonTypes.ts';
import {
  calculateEnergyEmissionLocal,
  ELECTRICITY_GRID_FACTORS,
} from '../shared/emissionFactors.ts';

const ENERGY_TYPES: EnergyType[] = ['Electricity', 'LPG', 'Natural Gas'];
const REGIONS: RegionCode[] = ['US', 'EU', 'UK', 'IN', 'GLOBAL'];

const UNIT_BY_TYPE: Record<EnergyType, EnergyUnit> = {
  Electricity: 'kWh',
  LPG: 'kg',
  'Natural Gas': 'm3',
};

export function EnergyPage() {
  const { profile, energyLogs, emissionRecords, logEnergy, deleteActivityRecord } = useEcoTrack();
  const [energyType, setEnergyType] = useState<EnergyType>('Electricity');
  const [quantity, setQuantity] = useState('9.5');
  const [region, setRegion] = useState<RegionCode>(profile.locationRegion || 'US');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const unit = UNIT_BY_TYPE[energyType];

  const preview = useMemo(() => {
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) return null;
    return calculateEnergyEmissionLocal(energyType, qty, region);
  }, [energyType, quantity, region]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 100000) return;

    setSubmitting(true);
    try {
      await logEnergy({
        energyType,
        quantity: qty,
        unit,
        region,
        date,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const totalEnergyKg = energyLogs.reduce((acc, e) => acc + e.co2eKg, 0);

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-8 p-6 flex flex-col justify-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Household Energy Tracking
          </h1>
          <p className="text-sm text-slate-600">
            Track grid electricity (kWh), cooking LPG (kg), and natural gas (m³) with regional grid factors.
          </p>
          <p className="text-sm text-slate-600 font-mono-num pt-1">
            Logged Energy Total: <strong className="text-slate-900">{totalEnergyKg.toFixed(2)} kg CO₂e</strong>
          </p>
        </div>
        <div className="md:col-span-4 h-36 md:h-auto overflow-hidden bg-slate-100">
          <ReliableImage
            src="/src/assets/images/ecotrack_energy_card_1797579158431.jpg"
            alt="Monocrystalline residential solar array"
            className="w-full h-full object-cover"
            fallbackLabel="Household Energy"
            FallbackIcon={Zap}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Zap className="w-5 h-5 text-emerald-800" />
            <h2 className="text-base font-semibold text-slate-900">Log Household Energy</h2>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">Energy Source</label>
            <div className="grid grid-cols-3 gap-2">
              {ENERGY_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setEnergyType(type)}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    energyType === type
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="en-qty" className="block text-xs font-medium text-slate-700">
                Consumption ({unit})
              </label>
              <input
                id="en-qty"
                type="number"
                step="0.1"
                min="0.1"
                max="100000"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="en-region" className="block text-xs font-medium text-slate-700">
                Grid Region
              </label>
              <select
                id="en-region"
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionCode)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r} ({ELECTRICITY_GRID_FACTORS[r].factor} kg/kWh)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="en-date" className="block text-xs font-medium text-slate-700">
              Usage Date
            </label>
            <input
              id="en-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          {preview && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-medium text-slate-800">
                  <Info className="w-3.5 h-3.5 text-emerald-700" />
                  Estimated Energy Emissions
                </span>
                <span className="font-mono-num font-semibold text-emerald-900">
                  {preview.co2eKg.toFixed(3)} kg CO₂e
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Factor: {preview.emissionFactor.toFixed(3)} {preview.unitLabel} · {preview.assumptions}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Calculating & Saving...' : 'Record Household Energy'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Energy Consumption History</h2>
            <span className="text-xs text-slate-500 font-mono-num">{energyLogs.length} entries</span>
          </div>

          {energyLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No household energy readings logged yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-6 font-medium">Source & Region</th>
                    <th className="py-3 px-4 font-medium">Date</th>
                    <th className="py-3 px-4 font-medium text-right">Usage</th>
                    <th className="py-3 px-4 font-medium text-right">CO₂e</th>
                    <th className="py-3 px-4 font-medium text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {energyLogs.map((log) => {
                    const linkedRecord = emissionRecords.find((r) => r.sourceLogId === log.id);
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6">
                          <p className="font-medium text-slate-900">{log.energyType}</p>
                          <p className="text-xs text-slate-500">
                            Region {log.region} · {log.calculationSource}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono-num text-slate-600">{log.date}</td>
                        <td className="py-3 px-4 text-right font-mono-num text-slate-700">
                          {log.quantity.toFixed(1)} {log.unit}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
                          {log.co2eKg.toFixed(2)} kg
                        </td>
                        <td className="py-3 px-4 text-right">
                          {linkedRecord && (
                            <button
                              type="button"
                              onClick={() => deleteActivityRecord(linkedRecord)}
                              className="p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors"
                              aria-label={`Delete ${log.energyType} log`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
