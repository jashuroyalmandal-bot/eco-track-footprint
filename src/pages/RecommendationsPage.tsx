import React, { useState } from 'react';
import { AlertCircle, Bookmark, BookmarkCheck, Cpu, Loader2, Trash2 } from 'lucide-react';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';

export function RecommendationsPage() {
  const {
    recommendations,
    aiInsightSummary,
    metrics,
    budget,
    generateAIRecommendations,
    toggleSaveRecommendation,
    deleteRecommendation,
  } = useEcoTrack();
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterSaved, setFilterSaved] = useState<'all' | 'saved'>('all');

  const handleGenerate = async () => {
    setGenerating(true);
    setErrorMsg(null);
    try {
      await generateAIRecommendations();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI advisor.');
    } finally {
      setGenerating(false);
    }
  };

  const visibleList =
    filterSaved === 'saved' ? recommendations.filter((r) => r.saved) : recommendations;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            AI Sustainability Recommendations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Personalized reduction actions grounded strictly in your logged transportation, food, and energy data.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cpu className="w-4 h-4" />}
          <span>{generating ? 'Analyzing Footprint...' : 'Generate AI Recommendations'}</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-sm text-red-800">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Could not generate recommendations</p>
            <p className="text-red-700 mt-0.5">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Telemetry Grounding Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="text-xs text-slate-500">
            <span>Telemetry Input Summary</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span className="font-mono-num">Today {metrics.todayCo2Kg.toFixed(1)} kg</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span className="font-mono-num">30-Day {metrics.monthlyCo2Kg.toFixed(1)} kg</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span className="font-mono-num">Daily Cap {budget.dailyBudgetKg.toFixed(1)} kg</span>
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            {aiInsightSummary?.highEmissionSource
              ? `Primary Emission Driver: ${aiInsightSummary.highEmissionSource}`
              : 'Ready to analyze your latest emission profile'}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {aiInsightSummary?.summary ??
              'Click "Generate AI Recommendations" to analyze your transportation, food, and household energy logs and produce a custom weekly carbon reduction plan.'}
          </p>
        </div>

        <div className="pt-4 lg:pt-0 lg:pl-6 border-t lg:border-t-0 lg:border-l border-slate-200 space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-800">Weekly Reduction Plan</h3>
          {aiInsightSummary && aiInsightSummary.weeklyPlan.length > 0 ? (
            <ol className="space-y-2 text-xs text-slate-600 list-decimal list-inside">
              {aiInsightSummary.weeklyPlan.map((step, idx) => (
                <li key={idx} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-xs text-slate-500">
              A 3-step weekly plan will appear here after running an AI analysis.
            </p>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setFilterSaved('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filterSaved === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Recommendations ({recommendations.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterSaved('saved')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              filterSaved === 'saved'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Saved ({recommendations.filter((r) => r.saved).length})
          </button>
        </div>
      </div>

      {visibleList.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          {filterSaved === 'saved'
            ? 'No saved recommendations yet. Bookmark any recommendation card to keep it in your profile.'
            : 'No AI recommendations generated yet. Click "Generate AI Recommendations" above.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleList.map((rec) => (
            <article
              key={rec.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs text-slate-500">
                    <span className="font-medium text-emerald-800">{rec.category}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span
                      className={
                        rec.priority === 'High'
                          ? 'text-amber-800 font-medium'
                          : 'text-slate-600'
                      }
                    >
                      {rec.priority} Priority
                    </span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="font-mono-num text-emerald-800 font-medium">
                      Est. -{rec.estimatedSavingsKg.toFixed(1)} kg/wk
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSaveRecommendation(rec.id)}
                      className={`p-1.5 rounded-md transition-colors ${
                        rec.saved
                          ? 'text-emerald-800 bg-emerald-50'
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                      aria-label={rec.saved ? 'Remove bookmark' : 'Save recommendation'}
                    >
                      {rec.saved ? (
                        <BookmarkCheck className="w-4 h-4" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRecommendation(rec.id)}
                      className="p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors"
                      aria-label="Delete recommendation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-semibold text-slate-900">{rec.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{rec.rationale}</p>

                <ul className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-700">
                  {rec.actionSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono-num text-emerald-800 font-semibold">{i + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
