import { useState } from 'react';
import { EcoChatbot } from './components/EcoChatbot.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OpeningOverview } from './components/OpeningOverview.tsx';
import { EcoTrackProvider, useEcoTrack } from './context/EcoTrackContext.tsx';
import { AppShell, type NavSection } from './layouts/AppShell.tsx';
import { AchievementsPage } from './pages/AchievementsPage.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { BudgetPage } from './pages/BudgetPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { EnergyPage } from './pages/EnergyPage.tsx';
import { FoodPage } from './pages/FoodPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { RecommendationsPage } from './pages/RecommendationsPage.tsx';
import { TransportationPage } from './pages/TransportationPage.tsx';

function EcoTrackWorkspace() {
  const { authReady } = useEcoTrack();
  const [showOpening, setShowOpening] = useState(true);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [chatOpen, setChatOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center">
        <div className="text-sm text-slate-600">Initializing EcoTrack workspace...</div>
      </div>
    );
  }

  const handleEnterWorkspace = (section: NavSection = 'dashboard') => {
    setActiveSection(section);
    setShowOpening(false);
  };

  return (
    <>
      {showOpening ? (
        <OpeningOverview onEnterWorkspace={handleEnterWorkspace} />
      ) : (
        <AppShell
          activeSection={activeSection}
          onNavigate={setActiveSection}
          onReturnOpening={() => setShowOpening(true)}
          onOpenChat={() => setChatOpen(true)}
        >
          {activeSection === 'dashboard' && <DashboardPage onNavigate={setActiveSection} />}
          {activeSection === 'transportation' && <TransportationPage />}
          {activeSection === 'food' && <FoodPage />}
          {activeSection === 'energy' && <EnergyPage />}
          {activeSection === 'recommendations' && <RecommendationsPage />}
          {activeSection === 'analytics' && <AnalyticsPage />}
          {activeSection === 'budget' && <BudgetPage />}
          {activeSection === 'achievements' && <AchievementsPage />}
          {activeSection === 'profile' && <ProfilePage />}
        </AppShell>
      )}
      <EcoChatbot open={chatOpen} onOpenChange={setChatOpen} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EcoTrackProvider>
        <EcoTrackWorkspace />
      </EcoTrackProvider>
    </ErrorBoundary>
  );
}
