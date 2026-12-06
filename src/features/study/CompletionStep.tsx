import React from 'react';
import { ExperimentSession } from '../../core/storage/types';
import { Icon } from '../../components/common/Icon';
import { AuthService } from '../../core/auth/auth-service';

interface CompletionStepProps {
  session: ExperimentSession;
  onNewSession: () => void;
  onOpenResearcher: () => void;
}

export const CompletionStep: React.FC<CompletionStepProps> = ({
  session,
  onNewSession,
  onOpenResearcher
}) => {
  const isAdmin = AuthService.getCurrentUser()?.role === 'admin';

  return (
    <div style={{ maxWidth: '540px', margin: '40px auto', width: '100%' }}>
      <div
        className="panel"
        style={{
          borderRadius: '20px',
          padding: '32px 28px',
          boxShadow: 'none',
          border: '1px solid var(--line)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          textAlign: 'center'
        }}
      >
        <div>
          <div
            style={{
              width: '48px',
              height: '48px',
              margin: '0 auto 14px',
              borderRadius: '14px',
              background: 'var(--raised)',
              border: '1px solid var(--line)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--ok)'
            }}
          >
            <Icon name="i-check-circle" />
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 600, margin: '0 0 8px' }}>
            Thank You for Participating
          </h2>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem', lineHeight: 1.55 }}>
            Your study session (<span style={{ fontFamily: 'var(--f-mono)', color: 'var(--ink)' }}>{session.id}</span>) is complete. All responses and eye-tracking data have been securely recorded.
          </p>
        </div>

        <div className="edge" style={{ borderTop: '1px solid var(--line)', paddingTop: '16px', justifyContent: 'center', gap: '12px' }}>
          <button
            type="button"
            className="ibtn primary"
            onClick={onNewSession}
            style={{ height: '38px', borderRadius: '10px', padding: '0 18px', fontWeight: 600 }}
          >
            <Icon name="i-arrow-left" size="sm" />
            <span>Back to Home</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              className="ibtn tb"
              onClick={onOpenResearcher}
              style={{ height: '38px', borderRadius: '10px', padding: '0 14px' }}
            >
              <Icon name="i-chart" size="sm" />
              <span>Researcher Dashboard</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
