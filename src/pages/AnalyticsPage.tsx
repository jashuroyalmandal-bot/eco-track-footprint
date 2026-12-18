import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';
import type { EmissionCategory } from '../shared/carbonTypes.ts';

type RangeFilter = '7D' | '14D' | '30D';
type CategoryFilter = 'All' | EmissionCategory;

const PIE_COLORS = ['#166534', '#10B981', '#0F766E'];

export function AnalyticsPage() {
  const { emissionRecords, metrics, budget } = useEcoTrack();
  const [range, setRange] = useState<RangeFilter>('14D');
  const [category, setCategory] = useState<CategoryFilter>('All');

  const dailySeries = useMemo(() => {
    const days = range === '7D' ? 7 : range === '14D' ? 14 : 30;
    const today = new Date();
    const map = new Map<string, number>();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      map.set(d.toISOString().slice(0, 10), 0);
    }

    for (const rec of emissionRecords) {
      if (category !== 'All' && rec.category !== category) continue;
      if (map.has(rec.date)) {
        map.set(rec.date, (map.get(rec.date) ?? 0) + rec.co2eKg);
      }
    }

    return Array.from(map.entries()).map(([date, val]) => ({
      label: date.slice(5),
      co2e: Number(val.toFixed(2)),
      budget: budget.dailyBudgetKg,
    }));
  }, [budget.dailyBudgetKg, category, emissionRecords, range]);

  const categoryTotals = useMemo(() => {
    const days = range === '7D' ? 7 : range === '14D' ? 14 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - (days - 1));
    const cutoffISO = cutoff.toISOString().slice(0, 10);

    const totals = { Transportation: 0, Food: 0, Energy: 0 };
    for (const rec of emissionRecords) {
      if (rec.date >= cutoffISO) {
        totals[rec.category] += rec.co2eKg;
      }
    }
    return [
      { name: 'Transportation', value: Number(totals.Transportation.toFixed(2)) },
      { name: 'Food', value: Number(totals.Food.toFixed(2)) },
      { name: 'Energy', value: Number(totals.Energy.toFixed(2)) },
    ];
  }, [emissionRecords, range]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Emission Analytics &amp; Trends
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Inspect daily trajectories, weekly category stacks, and monthly budget comparisons.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['7D', '14D', '30D'] as RangeFilter[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  range === r ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['All', 'Transportation', 'Food', 'Energy'] as CategoryFilter[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of 4 Recharts Views */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Daily CO2 Line Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Daily CO₂ Emission Line ({range} · {category})
            </h2>
            <p className="text-xs text-slate-500">Daily logged emissions in kg CO₂e</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailySeries} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} unit=" kg" />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="co2e"
                  name="Logged CO2e (kg)"
                  stroke="#166534"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#166534' }}
                />
                <Line
                  type="monotone"
                  dataKey="budget"
                  name="Daily Budget"
                  stroke="#D97706"
                  strokeDasharray="4 4"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Weekly Emission Stacked Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Weekly Emission Breakdown</h2>
            <p className="text-xs text-slate-500">4-week rolling comparison across all categories</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.weeklyTrend} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} unit=" kg" />
                <Tooltip />
                <Legend />
                <Bar dataKey="Transportation" stackId="a" fill="#166534" />
                <Bar dataKey="Food" stackId="a" fill="#10B981" />
                <Bar dataKey="Energy" stackId="a" fill="#0F766E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Monthly Emission Comparison */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Monthly Footprint Comparison</h2>
            <p className="text-xs text-slate-500">
              Current 30-day &amp; projected monthly run-rate vs your {budget.monthlyBudgetKg} kg cap
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.monthlyComparison} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} unit=" kg" />
                <Tooltip />
                <Legend />
                <Bar dataKey="emissions" name="Emissions (kg)" fill="#166534" radius={[4, 4, 0, 0]} />
                <Bar dataKey="budget" name="Monthly Budget (kg)" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Transportation vs Food vs Energy Pie Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Transportation vs Food vs Energy ({range})
            </h2>
            <p className="text-xs text-slate-500">Proportional share across your three tracked sectors</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryTotals.filter((c) => c.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={92}
                  paddingAngle={3}
                >
                  {categoryTotals
                    .filter((c) => c.value > 0)
                    .map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip formatter={(v) => `${Number(v ?? 0).toFixed(2)} kg CO₂e`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
