import React, { useState, useEffect } from 'react';
import { Header, AppView } from './components/common/Header';
import { LandingBackground } from './components/common/LandingBackground';
import { StudyContainer } from './features/study/StudyContainer';
import { ResearcherDashboard } from './features/researcher/ResearcherDashboard';
import { JourneyDashboard } from './features/analytics/JourneyDashboard';
import { LoginView } from './features/auth/LoginView';
import { AuthService, AuthUser } from './core/auth/auth-service';

type Theme = 'dark' | 'light';

const getInitialTheme = (): Theme => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('ta-theme') as Theme | null;
    if (saved === 'light' || saved === 'dark') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
  }
  return 'dark';
};

const getInitialView = (user: AuthUser | null): AppView => {
  if (!user || user.role === 'user') return 'study';
  if (typeof window !== 'undefined') {
    const p = window.location.pathname.toLowerCase();
    if (p.includes('analytics') || p.includes('journey')) return 'analytics';
    if (p.includes('researcher')) return 'researcher';
  }
  return 'researcher';
};

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => AuthService.getCurrentUser());
  const [currentView, setCurrentView] = useState<AppView>(() => getInitialView(AuthService.getCurrentUser()));
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [isStudyLanding, setIsStudyLanding] = useState(true);

  // Strictly enforce role restrictions:
  // - users can only access 'study'
  // - admins (researchers) only access 'researcher' or 'analytics'
  useEffect(() => {
    if (currentUser?.role === 'user' && currentView !== 'study') {
      setCurrentView('study');
    } else if (currentUser?.role === 'admin' && currentView === 'study') {
      setCurrentView('researcher');
      setIsStudyLanding(false);
    }
  }, [currentUser, currentView]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem('ta-theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleLoginSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    if (user.role === 'admin') {
      setCurrentView('researcher');
      setIsStudyLanding(false);
    } else {
      setCurrentView('study');
      setIsStudyLanding(true);
    }
  };

  const handleSignOut = () => {
    AuthService.logout();
    setCurrentUser(null);
    setCurrentView('study');
    setIsStudyLanding(true);
  };

  const isLandingPage = !currentUser || (currentView === 'study' && isStudyLanding);

  return (
    <>
      <div className="shell" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 1 }}>
        <Header
          currentView={currentView}
          onNavigate={(view) => {
            if (currentUser?.role === 'user' && view !== 'study') return;
            if (currentUser?.role === 'admin' && view === 'study') return;
            setCurrentView(view);
            if (view !== 'study') setIsStudyLanding(false);
          }}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          currentUser={currentUser}
          onSignOut={handleSignOut}
        />

        <main style={{ flex: 1 }}>
          {!currentUser ? (
            <LoginView onLoginSuccess={handleLoginSuccess} />
          ) : (
            <>
              {currentView === 'study' && currentUser.role === 'user' && (
                <StudyContainer
                  onNavigate={(view) => {
                    if (currentUser.role !== 'user') {
                      setCurrentView(view);
                    }
                  }}
                  onStepChange={setIsStudyLanding}
                />
              )}
              {currentView === 'researcher' && currentUser.role === 'admin' && (
                <ResearcherDashboard onNavigate={setCurrentView} viewMode="results" />
              )}
              {currentView === 'problems' && currentUser.role === 'admin' && (
                <ResearcherDashboard onNavigate={setCurrentView} viewMode="problems" />
              )}
              {currentView === 'analytics' && currentUser.role === 'admin' && (
                <JourneyDashboard onNavigate={setCurrentView} />
              )}
            </>
          )}
        </main>
      </div>

      {isLandingPage && <LandingBackground theme={theme} />}
    </>
  );
};
