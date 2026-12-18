import React, { useMemo, useState } from 'react';
import { Info, Plus, Trash2, Utensils } from 'lucide-react';
import { ReliableImage } from '../components/ReliableImage.tsx';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';
import type { FoodCategory } from '../shared/carbonTypes.ts';
import { calculateFoodEmissionLocal, FOOD_PRESETS } from '../shared/emissionFactors.ts';

const FOOD_CATEGORIES: FoodCategory[] = ['Vegetarian', 'Vegan', 'Dairy', 'Meat', 'Seafood'];

export function FoodPage() {
  const { foodLogs, emissionRecords, logFood, deleteActivityRecord } = useEcoTrack();
  const [category, setCategory] = useState<FoodCategory>('Vegetarian');
  const [foodItem, setFoodItem] = useState('Vegetarian Pasta / Grain');
  const [servings, setServings] = useState('1');
  const [quantityKg, setQuantityKg] = useState('0.30');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [submitting, setSubmitting] = useState(false);

  const categoryPresets = useMemo(
    () => FOOD_PRESETS.filter((p) => p.category === category),
    [category]
  );

  const handleCategoryChange = (nextCat: FoodCategory) => {
    setCategory(nextCat);
    const first = FOOD_PRESETS.find((p) => p.category === nextCat);
    if (first) {
      setFoodItem(first.item);
      setQuantityKg(first.defaultServingKg.toFixed(2));
      setServings('1');
    }
  };

  const handlePresetPick = (item: string, defaultKg: number) => {
    setFoodItem(item);
    const count = Math.max(1, Number(servings) || 1);
    setQuantityKg((defaultKg * count).toFixed(2));
  };

  const preview = useMemo(() => {
    const qty = Number(quantityKg);
    if (!Number.isFinite(qty) || qty <= 0 || !foodItem.trim()) return null;
    return calculateFoodEmissionLocal(category, foodItem, qty);
  }, [category, foodItem, quantityKg]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(quantityKg);
    const srv = Number(servings);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(srv) || srv <= 0) return;

    setSubmitting(true);
    try {
      await logFood({
        category,
        foodItem: foodItem.trim(),
        quantityKg: qty,
        servings: srv,
        date,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const totalFoodKg = foodLogs.reduce((acc, f) => acc + f.co2eKg, 0);

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-8 p-6 flex flex-col justify-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Food Consumption Tracking
          </h1>
          <p className="text-sm text-slate-600">
            Monitor dietary carbon intensity across plant-based, dairy, seafood, and meat meals.
          </p>
          <p className="text-sm text-slate-600 font-mono-num pt-1">
            Logged Food Total: <strong className="text-slate-900">{totalFoodKg.toFixed(2)} kg CO₂e</strong>
          </p>
        </div>
        <div className="md:col-span-4 h-36 md:h-auto overflow-hidden bg-slate-100">
          <ReliableImage
            src="/src/assets/images/ecotrack_food_card_1797579158600.jpg"
            alt="Seasonal plant-forward harvest meal bowl"
            className="w-full h-full object-cover"
            fallbackLabel="Food Tracking"
            FallbackIcon={Utensils}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Utensils className="w-5 h-5 text-emerald-800" />
            <h2 className="text-base font-semibold text-slate-900">Log Food Entry</h2>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700">Food Category</label>
            <div className="flex flex-wrap gap-2">
              {FOOD_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    category === cat
                      ? 'bg-emerald-800 text-white border-emerald-800'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {categoryPresets.length > 0 && (
            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-700">Quick Reference Items</span>
              <div className="flex flex-wrap gap-1.5">
                {categoryPresets.map((preset) => (
                  <button
                    key={preset.item}
                    type="button"
                    onClick={() => handlePresetPick(preset.item, preset.defaultServingKg)}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                      foodItem === preset.item
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900 font-medium'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {preset.item}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="fd-item" className="block text-xs font-medium text-slate-700">
              Food Item Name
            </label>
            <input
              id="fd-item"
              type="text"
              required
              maxLength={80}
              value={foodItem}
              onChange={(e) => setFoodItem(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="fd-servings" className="block text-xs font-medium text-slate-700">
                Servings
              </label>
              <input
                id="fd-servings"
                type="number"
                step="0.5"
                min="0.5"
                max="100"
                required
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fd-qty" className="block text-xs font-medium text-slate-700">
                Weight (kg)
              </label>
              <input
                id="fd-qty"
                type="number"
                step="0.01"
                min="0.01"
                max="500"
                required
                value={quantityKg}
                onChange={(e) => setQuantityKg(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="fd-date" className="block text-xs font-medium text-slate-700">
                Date
              </label>
              <input
                id="fd-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          {preview && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-medium text-slate-800">
                  <Info className="w-3.5 h-3.5 text-emerald-700" />
                  Estimated Meal Emissions
                </span>
                <span className="font-mono-num font-semibold text-emerald-900">
                  {preview.co2eKg.toFixed(3)} kg CO₂e
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Factor: {preview.emissionFactor.toFixed(2)} {preview.unitLabel} · {preview.assumptions}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Saving Food Log...' : 'Record Food Consumption'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Food Consumption History</h2>
            <span className="text-xs text-slate-500 font-mono-num">{foodLogs.length} entries</span>
          </div>

          {foodLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No food logs recorded yet. Log your first meal on the left.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-6 font-medium">Item & Category</th>
                    <th className="py-3 px-4 font-medium">Date</th>
                    <th className="py-3 px-4 font-medium text-right">Qty</th>
                    <th className="py-3 px-4 font-medium text-right">CO₂e</th>
                    <th className="py-3 px-4 font-medium text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {foodLogs.map((log) => {
                    const linkedRecord = emissionRecords.find((r) => r.sourceLogId === log.id);
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6">
                          <p className="font-medium text-slate-900">{log.foodItem}</p>
                          <p className="text-xs text-slate-500">
                            {log.category} · {log.servings} serving(s)
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono-num text-slate-600">{log.date}</td>
                        <td className="py-3 px-4 text-right font-mono-num text-slate-700">
                          {log.quantityKg.toFixed(2)} kg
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
                              aria-label={`Delete ${log.foodItem}`}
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
