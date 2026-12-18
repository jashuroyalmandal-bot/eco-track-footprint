import React, { useEffect, useState } from 'react';
import { Award, BookmarkCheck, Download, Save, Trash2 } from 'lucide-react';
import { ReliableImage } from '../components/ReliableImage.tsx';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';
import type { EmissionCategory, RegionCode } from '../shared/carbonTypes.ts';

const REGIONS: RegionCode[] = ['US', 'EU', 'UK', 'IN', 'GLOBAL'];

export function ProfilePage() {
  const {
    profile,
    user,
    emissionRecords,
    recommendations,
    achievements,
    updateProfile,
    deleteActivityRecord,
  } = useEcoTrack();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [locationRegion, setLocationRegion] = useState<RegionCode>(profile.locationRegion);
  const [householdSize, setHouseholdSize] = useState(String(profile.householdSize));
  const [sustainabilityGoal, setSustainabilityGoal] = useState(
    profile.sustainabilityGoal ?? ''
  );
  const [saving, setSaving] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'All' | EmissionCategory>('All');

  useEffect(() => {
    setDisplayName(profile.displayName);
    setLocationRegion(profile.locationRegion);
    setHouseholdSize(String(profile.householdSize));
    setSustainabilityGoal(profile.sustainabilityGoal ?? '');
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        displayName,
        locationRegion,
        sustainabilityGoal,
        householdSize: Number(householdSize),
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredRecords =
    historyFilter === 'All'
      ? emissionRecords
      : emissionRecords.filter((r) => r.category === historyFilter);

  const exportCsv = () => {
    const header = 'Date,Category,Activity,CO2e_kg,Emission_Factor,Calculation_Source\n';
    const rows = filteredRecords
      .map(
        (r) =>
          `"${r.date}","${r.category}","${r.title.replace(/"/g, '""')}",${r.co2eKg.toFixed(3)},${r.emissionFactor},"${r.calculationSource.replace(/"/g, '""')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ecotrack-emissions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const savedRecs = recommendations.filter((r) => r.saved);

  return (
    <div className="space-y-8">
      {/* Editorial Profile Header Banner */}
      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-emerald-950">
        <ReliableImage
          src="/src/assets/images/ecotrack_forest_canopy_1797578247592.jpg"
          alt="Temperate forest canopy"
          className="w-full h-44 object-cover opacity-55"
          fallbackLabel="EcoTrack Profile"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
        <div className="relative sm:absolute sm:inset-x-0 sm:bottom-0 p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
          <div className="flex items-center gap-4">
            <ReliableImage
              src={profile.photoUrl || '/src/assets/images/ecotrack_profile_avatar_1797578247589.jpg'}
              alt={profile.displayName}
              className="w-16 h-16 rounded-full object-cover border-2 border-white/80 shrink-0"
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{profile.displayName}</h1>
              <p className="text-xs text-emerald-100">
                {profile.email}
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>Region {profile.locationRegion}</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>{user ? 'Verified Google Account' : 'Demo Profile'}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium bg-white text-slate-900 hover:bg-emerald-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download CSV Report</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900 pb-3 border-b border-slate-100">
            Profile &amp; Sustainability Goals
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="pf-name" className="block text-xs font-medium text-slate-700">
              Display Name
            </label>
            <input
              id="pf-name"
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pf-region" className="block text-xs font-medium text-slate-700">
                Default Electricity Grid
              </label>
              <select
                id="pf-region"
                value={locationRegion}
                onChange={(e) => setLocationRegion(e.target.value as RegionCode)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pf-house" className="block text-xs font-medium text-slate-700">
                Household Size
              </label>
              <input
                id="pf-house"
                type="number"
                min="1"
                max="20"
                required
                value={householdSize}
                onChange={(e) => setHouseholdSize(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pf-goal" className="block text-xs font-medium text-slate-700">
              Personal Sustainability Goal
            </label>
            <textarea
              id="pf-goal"
              rows={3}
              maxLength={280}
              value={sustainabilityGoal}
              onChange={(e) => setSustainabilityGoal(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Profile...' : 'Update Profile'}</span>
          </button>
        </form>

        {/* Saved Recommendations & Achievement Summary */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <BookmarkCheck className="w-4 h-4 text-emerald-700" />
                Saved Recommendations ({savedRecs.length})
              </h2>
            </div>
            {savedRecs.length === 0 ? (
              <p className="text-sm text-slate-500">
                Bookmark recommendations from the AI Recommendations page to keep them pinned here.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {savedRecs.map((r) => (
                  <div key={r.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="text-xs text-slate-500">
                      <span className="font-medium text-emerald-800">{r.category}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="font-mono-num">Est. -{r.estimatedSavingsKg.toFixed(1)} kg/wk</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">{r.title}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-700" />
              Achievement History ({achievements.length})
            </h2>
            {achievements.length === 0 ? (
              <p className="text-sm text-slate-500">
                Log activities to begin unlocking verified sustainability badges.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {achievements.map((a) => (
                  <div key={a.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-sm">
                    <span className="font-medium text-slate-900">{a.title}</span>
                    <span className="text-xs text-slate-500">{a.verifiedMetric}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Emission Report Ledger */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">
            Complete Carbon Activity Ledger ({filteredRecords.length})
          </h2>
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['All', 'Transportation', 'Food', 'Energy'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setHistoryFilter(cat)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  historyFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No emission records match this filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-6 font-medium">Activity</th>
                  <th className="py-3 px-4 font-medium">Category &amp; Source</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Factor</th>
                  <th className="py-3 px-4 font-medium text-right">CO₂e</th>
                  <th className="py-3 px-4 font-medium text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6 font-medium text-slate-900">{rec.title}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      <span>{rec.category}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{rec.calculationSource}</span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono-num text-slate-600">{rec.date}</td>
                    <td className="py-3 px-4 text-right text-xs font-mono-num text-slate-600">
                      {rec.emissionFactor.toFixed(3)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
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
        )}
      </div>
    </div>
  );
}
