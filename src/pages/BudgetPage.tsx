import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Gauge, Save } from 'lucide-react';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';

export function BudgetPage() {
  const { budget, metrics, updateBudget } = useEcoTrack();
  const [dailyBudgetKg, setDailyBudgetKg] = useState(String(budget.dailyBudgetKg));
  const [monthlyBudgetKg, setMonthlyBudgetKg] = useState(String(budget.monthlyBudgetKg));
  const [reductionTargetPct, setReductionTargetPct] = useState(String(budget.reductionTargetPct));
  const [warningThresholdPct, setWarningThresholdPct] = useState(
    String(budget.warningThresholdPct)
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDailyBudgetKg(String(budget.dailyBudgetKg));
    setMonthlyBudgetKg(String(budget.monthlyBudgetKg));
    setReductionTargetPct(String(budget.reductionTargetPct));
    setWarningThresholdPct(String(budget.warningThresholdPct));
  }, [budget]);

  const dailyPct = budget.dailyBudgetKg > 0 ? (metrics.todayCo2Kg / budget.dailyBudgetKg) * 100 : 0;
  const monthlyPct =
    budget.monthlyBudgetKg > 0 ? (metrics.monthlyCo2Kg / budget.monthlyBudgetKg) * 100 : 0;

  const getStatusMeta = (pct: number) => {
    if (pct >= 100) {
      return {
        label: 'Budget Exceeded',
        colorClass: 'text-red-700',
        barClass: 'bg-red-600',
        Icon: AlertTriangle,
      };
    }
    if (pct >= budget.warningThresholdPct) {
      return {
        label: 'Approaching Warning Threshold',
        colorClass: 'text-amber-700',
        barClass: 'bg-amber-600',
        Icon: AlertTriangle,
      };
    }
    return {
      label: 'On Track Within Allowance',
      colorClass: 'text-emerald-700',
      barClass: 'bg-emerald-700',
      Icon: CheckCircle2,
    };
  };

  const dailyStatus = getStatusMeta(dailyPct);
  const monthlyStatus = getStatusMeta(monthlyPct);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateBudget({
        dailyBudgetKg: Number(dailyBudgetKg),
        monthlyBudgetKg: Number(monthlyBudgetKg),
        reductionTargetPct: Number(reductionTargetPct),
        warningThresholdPct: Number(warningThresholdPct),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Carbon Budget Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Define daily and monthly CO₂e allowances, warning thresholds, and personal reduction targets.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Allowance Status Cards */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Daily Carbon Allowance</h2>
                <p className="text-xs text-slate-500">Today&apos;s logged total vs daily budget cap</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${dailyStatus.colorClass}`}>
                <dailyStatus.Icon className="w-4 h-4" />
                {dailyStatus.label}
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <div className="font-mono-num">
                <span className="text-3xl font-semibold text-slate-900">
                  {metrics.todayCo2Kg.toFixed(2)}
                </span>
                <span className="text-sm text-slate-500 ml-1.5">
                  / {budget.dailyBudgetKg.toFixed(1)} kg CO₂e
                </span>
              </div>
              <span className="font-mono-num text-sm font-medium text-slate-700">
                {Math.max(0, budget.dailyBudgetKg - metrics.todayCo2Kg).toFixed(2)} kg remaining
              </span>
            </div>

            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${dailyStatus.barClass}`}
                style={{ width: `${Math.min(100, dailyPct)}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 font-mono-num">
              {dailyPct.toFixed(1)}% utilized · Warning alert triggers at {budget.warningThresholdPct}%
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Monthly Carbon Allowance</h2>
                <p className="text-xs text-slate-500">Rolling 30-day cumulative footprint vs monthly limit</p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${monthlyStatus.colorClass}`}
              >
                <monthlyStatus.Icon className="w-4 h-4" />
                {monthlyStatus.label}
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <div className="font-mono-num">
                <span className="text-3xl font-semibold text-slate-900">
                  {metrics.monthlyCo2Kg.toFixed(1)}
                </span>
                <span className="text-sm text-slate-500 ml-1.5">
                  / {budget.monthlyBudgetKg.toFixed(0)} kg CO₂e
                </span>
              </div>
              <span className="font-mono-num text-sm font-medium text-slate-700">
                {Math.max(0, budget.monthlyBudgetKg - metrics.monthlyCo2Kg).toFixed(1)} kg remaining
              </span>
            </div>

            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${monthlyStatus.barClass}`}
                style={{ width: `${Math.min(100, monthlyPct)}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 font-mono-num">
              {monthlyPct.toFixed(1)}% utilized · Personal reduction target: {budget.reductionTargetPct}%
            </p>
          </div>
        </div>

        {/* Budget Configuration Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <Gauge className="w-5 h-5 text-emerald-800" />
            <h2 className="text-base font-semibold text-slate-900">Configure Limits &amp; Alerts</h2>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bg-daily" className="block text-xs font-medium text-slate-700">
              Daily CO₂e Budget (kg)
            </label>
            <input
              id="bg-daily"
              type="number"
              step="0.5"
              min="1"
              max="5000"
              required
              value={dailyBudgetKg}
              onChange={(e) => setDailyBudgetKg(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="bg-monthly" className="block text-xs font-medium text-slate-700">
              Monthly CO₂e Budget (kg)
            </label>
            <input
              id="bg-monthly"
              type="number"
              step="5"
              min="10"
              max="150000"
              required
              value={monthlyBudgetKg}
              onChange={(e) => setMonthlyBudgetKg(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="bg-target" className="block text-xs font-medium text-slate-700">
                Reduction Target (%)
              </label>
              <input
                id="bg-target"
                type="number"
                min="0"
                max="100"
                required
                value={reductionTargetPct}
                onChange={(e) => setReductionTargetPct(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="bg-warn" className="block text-xs font-medium text-slate-700">
                Warning Alert At (%)
              </label>
              <input
                id="bg-warn"
                type="number"
                min="50"
                max="100"
                required
                value={warningThresholdPct}
                onChange={(e) => setWarningThresholdPct(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Budget...' : 'Save Carbon Budget'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
