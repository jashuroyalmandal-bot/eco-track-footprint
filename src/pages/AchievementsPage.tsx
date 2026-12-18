import React from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';
import { BADGE_CATALOG } from '../shared/emissionFactors.ts';

export function AchievementsPage() {
  const { achievements } = useEcoTrack();
  const unlockedMap = new Map(achievements.map((a) => [a.badgeKey, a]));

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Sustainability Achievements
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Milestone badges earned automatically from verified activity logs and budget adherence.
          </p>
        </div>
        <div className="text-sm font-mono-num text-slate-700">
          Unlocked: <strong className="text-emerald-900">{achievements.length}</strong> /{' '}
          {BADGE_CATALOG.length} badges
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {BADGE_CATALOG.map((badge) => {
          const unlocked = unlockedMap.get(badge.badgeKey);
          return (
            <div
              key={badge.badgeKey}
              className={`rounded-xl border p-6 flex flex-col justify-between gap-4 ${
                unlocked
                  ? 'bg-white border-emerald-300'
                  : 'bg-slate-50/70 border-slate-200 opacity-85'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      unlocked
                        ? 'bg-emerald-800 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    <Award className="w-5 h-5" />
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                      unlocked ? 'text-emerald-800' : 'text-slate-500'
                    }`}
                  >
                    {unlocked ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Unlocked</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked</span>
                      </>
                    )}
                  </span>
                </div>

                <h2 className="text-base font-semibold text-slate-900">{badge.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{badge.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                {unlocked ? (
                  <span>Verified: {unlocked.verifiedMetric}</span>
                ) : (
                  <span>Requirement: {badge.criteriaLabel}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
