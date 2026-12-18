import React from 'react';
import { ArrowRight, Car, Cpu, Leaf, LogIn, Utensils, Zap } from 'lucide-react';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';
import type { NavSection } from '../layouts/AppShell.tsx';
import { ReliableImage } from './ReliableImage.tsx';

interface OpeningOverviewProps {
  onEnterWorkspace: (section?: NavSection) => void;
}

export function OpeningOverview({ onEnterWorkspace }: OpeningOverviewProps) {
  const { user, metrics, loginWithGoogle } = useEcoTrack();

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#111C16] flex flex-col">
      {/* Top Bar Contract: Brand wordmark — 4 nav links — 1 primary CTA */}
      <header className="bg-white border-b border-slate-200 px-6 sm:px-10 h-16 flex items-center justify-between gap-8">
        <span className="inline-flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          <span className="w-7 h-7 rounded-md bg-emerald-800 text-white flex items-center justify-center">
            <Leaf className="w-4 h-4" />
          </span>
          EcoTrack
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onEnterWorkspace('transportation')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Transportation
          </button>
          <button
            type="button"
            onClick={() => onEnterWorkspace('food')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Food Tracking
          </button>
          <button
            type="button"
            onClick={() => onEnterWorkspace('energy')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Household Energy
          </button>
          <button
            type="button"
            onClick={() => onEnterWorkspace('analytics')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Analytics
          </button>
        </nav>

        <button
          type="button"
          onClick={() => onEnterWorkspace('dashboard')}
          className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Open Dashboard
        </button>
      </header>

      {/* Hero Split */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-6 sm:px-10 py-10 sm:py-14 space-y-12">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-6 py-2">
            <div className="space-y-4">
              <p className="text-xs font-medium text-emerald-800">
                Personal Carbon Intelligence · Real-Time Emissions &amp; AI Guidance
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
                Measure every daily footprint and turn insights into lower emissions.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                EcoTrack calculates CO₂e across daily commutes, food choices, and household energy using transparent emission factors—paired with personal carbon budgets, analytics, and a live AI sustainability advisor.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onEnterWorkspace('dashboard')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Enter Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!user && (
                <button
                  type="button"
                  onClick={loginWithGoogle}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4 text-emerald-800" />
                  <span>Sign In with Google</span>
                </button>
              )}
            </div>

            {/* Clean inline metrics strip */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Today&apos;s Footprint</p>
                <p className="font-mono-num text-xl font-semibold text-slate-900 mt-0.5">
                  {metrics.todayCo2Kg.toFixed(1)} kg
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">30-Day Total</p>
                <p className="font-mono-num text-xl font-semibold text-slate-900 mt-0.5">
                  {metrics.monthlyCo2Kg.toFixed(1)} kg
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Adherence Index</p>
                <p className="font-mono-num text-xl font-semibold text-emerald-800 mt-0.5">
                  {metrics.impactScore} / 100
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-emerald-950 min-h-[280px]">
            <ReliableImage
              src="/src/assets/images/ecotrack_opening_hero_1797579159319.jpg"
              alt="Sustainable solar-equipped timber pavilion in temperate forest"
              className="w-full h-full lg:h-full object-cover"
              fallbackLabel="EcoTrack Sustainability"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white flex items-end justify-between gap-4">
              <div>
                <p className="text-xs text-emerald-200">
                  Integrated Carbon Ledger · Cloud Sync Ready
                </p>
                <p className="text-sm sm:text-base font-semibold mt-0.5">
                  Track transit, dietary impact, and residential electricity in one workspace.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Three Core Tracking Pillar Cards with Reliable Images */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Three Core Carbon Monitoring Modules
              </h2>
              <p className="text-sm text-slate-600">
                Select any module to log activities, inspect emission factors, or ask the AI Sustainability Assistant.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <button
              type="button"
              onClick={() => onEnterWorkspace('transportation')}
              className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-emerald-700 transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <ReliableImage
                  src="/src/assets/images/ecotrack_transport_card_1797579159457.jpg"
                  alt="Electric commuter train and cyclists along green corridor"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  fallbackLabel="Transportation Module"
                  FallbackIcon={Car}
                />
              </div>
              <div className="p-5 space-y-1.5">
                <div className="text-xs text-slate-500">
                  <span>Module 01</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>Car, Transit, EV &amp; Active Travel</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  Transportation Tracking
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Calculate per-kilometer emissions across fuel types using transparent DEFRA/EPA factors.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onEnterWorkspace('food')}
              className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-emerald-700 transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <ReliableImage
                  src="/src/assets/images/ecotrack_food_card_1797579158600.jpg"
                  alt="Plant-forward harvest meal bowl on stone table"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  fallbackLabel="Food Consumption Module"
                  FallbackIcon={Utensils}
                />
              </div>
              <div className="p-5 space-y-1.5">
                <div className="text-xs text-slate-500">
                  <span>Module 02</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>Lifecycle Meal Intensity</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  Food Consumption Tracking
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Compare vegan, vegetarian, dairy, seafood, and meat servings with instant CO₂e estimates.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onEnterWorkspace('energy')}
              className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-emerald-700 transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <ReliableImage
                  src="/src/assets/images/ecotrack_energy_card_1797579158431.jpg"
                  alt="Residential monocrystalline solar panels in morning sunlight"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  fallbackLabel="Household Energy Module"
                  FallbackIcon={Zap}
                />
              </div>
              <div className="p-5 space-y-1.5">
                <div className="text-xs text-slate-500">
                  <span>Module 03</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>Electricity, LPG &amp; Gas</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  Household Energy Tracking
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Log kWh electricity, LPG, and natural gas scaled to your regional grid intensity factor.
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* AI Chatbot Spotlight Strip */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <ReliableImage
              src="/src/assets/images/ecotrack_assistant_emblem_1797579160363.jpg"
              alt="EcoTrack Sustainability Assistant emblem"
              className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
              fallbackLabel="AI Advisor"
              FallbackIcon={Cpu}
            />
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Interactive AI Sustainability Chatbot Included
              </h2>
              <p className="text-sm text-slate-600 max-w-2xl">
                Ask questions anytime inside the workspace to get tailored commute, diet, and energy reduction tips grounded in your live emissions data.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onEnterWorkspace('recommendations')}
            className="px-4 py-2.5 text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Explore AI Insights
          </button>
        </section>
      </main>
    </div>
  );
}
