import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Database,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';
import type { NavSection } from '../layouts/AppShell.tsx';

const CATEGORY_COLORS: Record<'Transportation' | 'Food' | 'Energy', string> = {
  Transportation: '#166534',
  Food: '#10B981',
  Energy: '#0F766E',
};

export function DashboardPage({ onNavigate }: { onNavigate: (section: NavSection) => void }) {
  const {
    user,
    loadingData,
    budget,
    metrics,
    emissionRecords,
    recommendations,
    deleteActivityRecord,
    loadSampleCloudData,
  } = useEcoTrack();

  const dailyPct = budget.dailyBudgetKg > 0 ? (metrics.todayCo2Kg / budget.dailyBudgetKg) * 100 : 0;
  const monthlyPct =
    budget.monthlyBudgetKg > 0 ? (metrics.monthlyCo2Kg / budget.monthlyBudgetKg) * 100 : 0;

  const dailyStatus =
    dailyPct >= 100
      ? { label: 'Over Daily Budget', color: 'text-red-700', Icon: AlertTriangle }
      : dailyPct >= budget.warningThresholdPct
      ? { label: 'Approaching Limit', color: 'text-amber-700', Icon: AlertTriangle }
      : { label: 'Within Budget', color: 'text-emerald-700', Icon: CheckCircle2 };

  const pieData = [
    { name: 'Transportation', value: metrics.breakdown.Transportation },
    { name: 'Food', value: metrics.breakdown.Food },
    { name: 'Energy', value: metrics.breakdown.Energy },
  ].filter((d) => d.value > 0);

  if (loadingData) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Title & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Sustainability Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Daily, weekly, and 30-day CO₂e totals compared against your personal carbon allowance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user && emissionRecords.length === 0 && (
            <button
              type="button"
              onClick={loadSampleCloudData}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              <span>Load Starter Sample Logs</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('transportation')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Log Carbon Activity</span>
          </button>
        </div>
      </div>

      {/* Empty State Prompt */}
      {emissionRecords.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <h2 className="text-xl font-semibold text-slate-900">No carbon logs recorded yet</h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            Start by logging a commute, meal, or household electricity reading to calculate your personal carbon footprint, or load starter sample records to explore analytics immediately.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('transportation')}
              className="px-4 py-2 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors"
            >
              Log First Entry
            </button>
            {user && (
              <button
                type="button"
                onClick={loadSampleCloudData}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
              >
                Load Sample Data
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* 4-Column KPI Row */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Key Carbon Metrics">
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Today&apos;s Emissions</span>
                <span>Target {budget.dailyBudgetKg.toFixed(1)} kg</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-3xl font-semibold text-slate-900">
                  {metrics.todayCo2Kg.toFixed(2)}
                </span>
                <span className="text-sm text-slate-500">kg CO₂e</span>
              </div>
              <div className={`flex items-center gap-1.5 text-xs font-medium ${dailyStatus.color}`}>
                <dailyStatus.Icon className="w-4 h-4 shrink-0" />
                <span>{dailyStatus.label}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{Math.round(dailyPct)}% used</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>7-Day Footprint</span>
                <span>Rolling Week</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-3xl font-semibold text-slate-900">
                  {metrics.weeklyCo2Kg.toFixed(2)}
                </span>
                <span className="text-sm text-slate-500">kg CO₂e</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                {metrics.reductionPct >= 0 ? (
                  <>
                    <ArrowDownRight className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="text-emerald-700 font-mono-num">
                      {metrics.reductionPct.toFixed(1)}% lower
                    </span>
                    <span className="text-slate-500">vs prior 7 days</span>
                  </>
                ) : (
                  <>
                    <ArrowUpRight className="w-4 h-4 text-amber-700 shrink-0" />
                    <span className="text-amber-700 font-mono-num">
                      {Math.abs(metrics.reductionPct).toFixed(1)}% higher
                    </span>
                    <span className="text-slate-500">vs prior 7 days</span>
                  </>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>30-Day Footprint</span>
                <span>Budget {budget.monthlyBudgetKg.toFixed(0)} kg</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-3xl font-semibold text-slate-900">
                  {metrics.monthlyCo2Kg.toFixed(1)}
                </span>
                <span className="text-sm text-slate-500">kg CO₂e</span>
              </div>
              <div className="space-y-1.5">
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      monthlyPct >= 100
                        ? 'bg-red-600'
                        : monthlyPct >= budget.warningThresholdPct
                        ? 'bg-amber-600'
                        : 'bg-emerald-700'
                    }`}
                    style={{ width: `${Math.min(100, monthlyPct)}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 font-mono-num">
                  {Math.max(0, budget.monthlyBudgetKg - metrics.monthlyCo2Kg).toFixed(1)} kg allowance remaining
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Budget Adherence Index</span>
                <span>Scale 0–100</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-3xl font-semibold text-emerald-800">
                  {metrics.impactScore}
                </span>
                <span className="text-sm text-slate-500">/ 100</span>
              </div>
              <p className="text-xs text-slate-600">
                Computed from today&apos;s {metrics.todayCo2Kg.toFixed(1)} kg output vs{' '}
                {budget.dailyBudgetKg.toFixed(1)} kg daily cap.
              </p>
            </div>
          </section>

          {/* Charts Row */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">14-Day Daily Emission Trend</h2>
                  <p className="text-xs text-slate-500">
                    Daily CO₂e (kg) plotted against your {budget.dailyBudgetKg.toFixed(1)} kg daily budget threshold
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-medium text-emerald-800 hover:underline whitespace-nowrap"
                >
                  Open Full Analytics
                </button>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.dailyTrend} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ecoAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#166534" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#166534" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748B' }} unit=" kg" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#CBD5E1',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <ReferenceLine
                      y={budget.dailyBudgetKg}
                      stroke="#D97706"
                      strokeDasharray="4 4"
                      label={{ value: 'Daily Cap', position: 'insideTopRight', fill: '#B45309', fontSize: 11 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Total CO2e (kg)"
                      stroke="#166534"
                      strokeWidth={2}
                      fill="url(#ecoAreaGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">30-Day Source Split</h2>
                <p className="text-xs text-slate-500">Share by Transportation, Food, and Energy</p>
              </div>

              {pieData.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-sm text-slate-500">
                  No 30-day emissions logged.
                </div>
              ) : (
                <>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={80}
                          paddingAngle={3}
                        >
                          {pieData.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={CATEGORY_COLORS[entry.name as keyof typeof CATEGORY_COLORS]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => `${Number(val ?? 0).toFixed(2)} kg CO₂e`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    {(['Transportation', 'Food', 'Energy'] as const).map((cat) => {
                      const val = metrics.breakdown[cat];
                      const pct =
                        metrics.monthlyCo2Kg > 0 ? Math.round((val / metrics.monthlyCo2Kg) * 100) : 0;
                      return (
                        <div key={cat} className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 text-slate-700 font-medium">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                            />
                            {cat}
                          </span>
                          <span className="font-mono-num text-slate-900">
                            {val.toFixed(2)} kg ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Bottom Split: Recent Activities & AI Suggestions */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Recent Carbon Activities</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('profile')}
                  className="text-xs font-medium text-emerald-800 hover:underline whitespace-nowrap"
                >
                  View Full History
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                      <th className="py-3 px-6 font-medium">Activity</th>
                      <th className="py-3 px-4 font-medium">Category & Date</th>
                      <th className="py-3 px-4 font-medium text-right">CO₂e</th>
                      <th className="py-3 px-4 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {emissionRecords.slice(0, 7).map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-6 font-medium text-slate-900">{rec.title}</td>
                        <td className="py-3 px-4 text-xs text-slate-500">
                          <span>{rec.category}</span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="font-mono-num">{rec.date}</span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num font-medium text-slate-900">
                          {rec.co2eKg.toFixed(2)} kg
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => deleteActivityRecord(rec)}
                            className="p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors"
                            aria-label={`Delete ${rec.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">AI Sustainability Focus</h2>
                  <Cpu className="w-4 h-4 text-emerald-700" />
                </div>

                {recommendations.slice(0, 2).map((rec) => (
                  <div key={rec.id} className="pb-4 border-b border-slate-100 last:border-0 last:pb-0 space-y-1.5">
                    <div className="text-xs text-slate-500">
                      <span className="font-medium text-emerald-800">{rec.category}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{rec.priority} Priority</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="font-mono-num">Est. -{rec.estimatedSavingsKg.toFixed(1)} kg/wk</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{rec.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{rec.rationale}</p>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('recommendations')}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors"
              >
                Generate Fresh AI Plan
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
