import React from 'react';
import { Icon } from './Icon';
import { HeroPuzzleIllustration } from './HeroPuzzleIllustration';
import { AuthUser } from '../../core/auth/auth-service';

export type AppView = 'study' | 'researcher' | 'problems' | 'analytics';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  statusChip?: React.ReactNode;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  currentUser: AuthUser | null;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  statusChip,
  theme,
  onToggleTheme,
  currentUser,
  onSignOut
}) => {
  const isAdmin = currentUser?.role === 'admin';
  const isUser = currentUser?.role === 'user';

  return (
    <header
      className="edge app-header"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        background: 'var(--bg)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        paddingTop: '10px',
        paddingBottom: '10px',
        borderBottom: '1px solid var(--line)',
        width: '100%',
        marginBottom: '10px'
      }}
    >
      <div className="l">
        <button
          type="button"
          onClick={() => {
            if (currentUser) onNavigate(isAdmin ? 'researcher' : 'study');
          }}
          style={{
            border: 0,
            background: 'transparent',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            cursor: currentUser ? 'pointer' : 'default',
            textAlign: 'left'
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              display: 'grid',
              placeItems: 'center',
              flex: 'none'
            }}
          >
            <HeroPuzzleIllustration size={30} idPrefix="nav" />
          </div>
          <div>
            <h1 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, lineHeight: 1.2 }}>
              Transformation-EyeGaze Study
            </h1>
            <span className="meta" style={{ fontSize: '0.74rem' }}>
              {isAdmin ? 'Researcher & Analytics Console' : 'Cognitive Science Experiment'}
            </span>
          </div>
        </button>
      </div>

      <div className="r" style={{ gap: '8px' }}>
        {statusChip}

        {/* Admin Navigation Options (Results & Analytics only — no Study view for Researcher) */}
        {isAdmin && (
          <>
            <button
              type="button"
              className={`ibtn tb ${currentView === 'researcher' ? 'primary' : ''}`}
              onClick={() => onNavigate('researcher')}
              style={{ height: '34px', borderRadius: '8px', padding: '0 12px', fontSize: '0.84rem' }}
            >
              <Icon name="i-chart" size="sm" />
              <span>Researcher</span>
            </button>
            <button
              type="button"
              className={`ibtn tb ${currentView === 'analytics' ? 'primary' : ''}`}
              onClick={() => onNavigate('analytics')}
              style={{ height: '34px', borderRadius: '8px', padding: '0 12px', fontSize: '0.84rem' }}
              title="Eye-Gaze & Hint Interaction Analytics"
            >
              <Icon name="i-eye" size="sm" />
              <span>Analytics</span>
            </button>
            <button
              type="button"
              className={`ibtn tb ${currentView === 'problems' ? 'primary' : ''}`}
              onClick={() => onNavigate('problems')}
              style={{ height: '34px', borderRadius: '8px', padding: '0 12px', fontSize: '0.84rem' }}
            >
              <Icon name="i-upload" size="sm" />
              <span>Problem Set Builder</span>
            </button>
          </>
        )}

        {/* Theme Toggle */}
        <button
          type="button"
          className="ibtn tb"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{ width: '34px', height: '34px', padding: 0, borderRadius: '8px', justifyContent: 'center' }}
        >
          <Icon name={theme === 'dark' ? 'i-sun' : 'i-moon'} size="sm" />
        </button>

        {/* Role Badge + Sign Out wrapped in one box */}
        {currentUser && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              height: '34px',
              borderRadius: '8px',
              border: '1px solid var(--line)',
              background: 'var(--sunken)',
              padding: '0 4px 0 10px',
              gap: '8px'
            }}
          >
            <span
              style={{
                fontSize: '0.76rem',
                fontWeight: 600,
                color: isAdmin ? 'var(--accent)' : 'var(--muted)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <Icon name={isAdmin ? 'i-shield' : 'i-user'} size="sm" />
              <span>{isAdmin ? 'Admin' : 'User'}</span>
            </span>
            <span style={{ width: '1px', height: '16px', background: 'var(--line)' }} />
            <button
              type="button"
              className="ibtn tb"
              onClick={onSignOut}
              title={`Sign out of ${currentUser.username} session`}
              style={{
                height: '26px',
                borderRadius: '6px',
                padding: '0 8px',
                fontSize: '0.78rem',
                gap: '5px',
                border: 'none',
                background: 'transparent'
              }}
            >
              <Icon name="i-log-out" size="sm" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
