import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Car,
  CheckCircle2,
  Cpu,
  Gauge,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  UserCircle,
  Utensils,
  X,
  Zap,
  AlertCircle,
} from 'lucide-react';
import { ReliableImage } from '../components/ReliableImage.tsx';
import { useEcoTrack } from '../context/EcoTrackContext.tsx';

export type NavSection =
  | 'dashboard'
  | 'transportation'
  | 'food'
  | 'energy'
  | 'recommendations'
  | 'analytics'
  | 'budget'
  | 'achievements'
  | 'profile';

interface AppShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onReturnOpening?: () => void;
  onOpenChat?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transportation', label: 'Transportation', icon: Car },
  { id: 'food', label: 'Food Tracking', icon: Utensils },
  { id: 'energy', label: 'Energy Tracking', icon: Zap },
  { id: 'recommendations', label: 'AI Recommendations', icon: Cpu },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'budget', label: 'Carbon Budget', icon: Gauge },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'profile', label: 'Profile', icon: UserCircle },
];

export function AppShell({
  activeSection,
  onNavigate,
  onReturnOpening,
  onOpenChat,
  children,
}: AppShellProps) {
  const { user, isDemoMode, profile, loginWithGoogle, logout, toast, dismissToast } =
    useEcoTrack();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeLabel = NAV_ITEMS.find((i) => i.id === activeSection)?.label ?? 'Dashboard';

  const handleNav = (id: NavSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F6F8F7] text-[#111C16]">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[256px] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => (onReturnOpening ? onReturnOpening() : handleNav('dashboard'))}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-emerald-700 rounded-md"
            title="Return to Opening Overview"
          >
            <span className="w-8 h-8 rounded-lg bg-emerald-800 text-white flex items-center justify-center shrink-0">
              <Leaf className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              EcoTrack
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-2 text-slate-500 hover:text-slate-900 rounded-lg"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-800 text-white'
                    : 'text-slate-700 hover:bg-emerald-50/70 hover:text-emerald-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-100' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          {onOpenChat && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenChat();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-900 bg-emerald-50/80 hover:bg-emerald-100 transition-colors whitespace-nowrap mt-2"
            >
              <MessageSquare className="w-4 h-4 shrink-0 text-emerald-800" />
              <span className="truncate">Eco Assistant Chat</span>
            </button>
          )}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2 shrink-0">
          <div className="px-3 py-2 flex items-center gap-3">
            <ReliableImage
              src={profile.photoUrl || '/src/assets/images/ecotrack_profile_avatar_1797578247589.jpg'}
              alt={profile.displayName}
              className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 truncate">{profile.displayName}</p>
              <p className="text-xs text-slate-500 truncate">
                {user ? 'Cloud Synced' : 'Demo Preview'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-800 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Logout</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={loginWithGoogle}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-900 bg-emerald-50 hover:bg-emerald-100 transition-colors whitespace-nowrap"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Sign In with Google</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-6 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="font-medium text-slate-700">EcoTrack</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isDemoMode ? (
              <button
                type="button"
                onClick={loginWithGoogle}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In to Save</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleNav('transportation')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Leaf className="w-4 h-4" />
                <span>Log Activity</span>
              </button>
            )}
          </div>
        </header>

        {/* Demo Context Notice (when unauthenticated) */}
        {isDemoMode && (
          <div className="bg-emerald-900 text-emerald-50 px-4 sm:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <p className="text-emerald-100">
              Viewing <strong className="font-semibold text-white">Demo Dataset</strong> (illustrative 14-day carbon logs). Changes stay in session until you sign in with Google.
            </p>
            <button
              type="button"
              onClick={loginWithGoogle}
              className="font-semibold text-white underline underline-offset-4 hover:text-emerald-200 whitespace-nowrap"
            >
              Connect Google Account
            </button>
          </div>
        )}

        {/* Toast Feedback */}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full px-4">
            <div
              role="status"
              className={`flex items-start gap-3 p-4 rounded-xl border bg-white shadow-lg ${
                toast.type === 'success' ? 'border-emerald-300' : 'border-red-300'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
              )}
              <p className="text-sm text-slate-800 flex-1">{toast.message}</p>
              <button
                type="button"
                onClick={dismissToast}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1360px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
