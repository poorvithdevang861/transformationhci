import React, { useState } from 'react';
import { HeroPuzzleIllustration } from '../../components/common/HeroPuzzleIllustration';
import { Icon } from '../../components/common/Icon';
import { AuthService, AuthUser } from '../../core/auth/auth-service';

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const res = await AuthService.loginAsync(username, password);
    if (res.success && res.user) {
      onLoginSuccess(res.user);
    } else {
      setError(res.error || 'Authentication failed');
    }
  };

  const handleQuickFill = (role: 'admin' | 'user') => {
    if (role === 'admin') {
      setUsername('Admin');
      setPassword('');
      setError(null);
    } else {
      setUsername('User');
      setPassword('User@123');
      setError(null);
    }
  };

  return (
    <div style={{ maxWidth: '480px', margin: '48px auto', width: '100%', padding: '0 16px' }}>
      <div
        className="panel"
        style={{
          borderRadius: '20px',
          padding: '32px 28px',
          boxShadow: 'none',
          border: '1px solid var(--line)',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px'
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center' }}>
          <div style={{ margin: '0 auto 12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
            <HeroPuzzleIllustration size={56} idPrefix="auth" />
          </div>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.45rem', fontWeight: 600, letterSpacing: '-0.01em' }}>
            Transformation Lab Access
          </h2>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.88rem', lineHeight: 1.5 }}>
            Sign in to access your designated experimental environment.
          </p>
        </div>

        {/* Quick Fill Pills for Easy Access */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
            background: 'var(--sunken)',
            padding: '8px',
            borderRadius: '12px',
            border: '1px solid var(--line)'
          }}
        >
          <button
            type="button"
            onClick={() => handleQuickFill('admin')}
            style={{
              padding: '10px 8px',
              borderRadius: '8px',
              border: username === 'Admin' ? '1px solid var(--accent)' : '1px solid var(--line)',
              background: username === 'Admin' ? 'var(--raised)' : 'transparent',
              color: 'var(--ink)',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.84rem' }}>
              <Icon name="i-shield" size="sm" />
              <span>Admin Role</span>
            </div>
            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Researcher & Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => handleQuickFill('user')}
            style={{
              padding: '10px 8px',
              borderRadius: '8px',
              border: username === 'User' ? '1px solid var(--accent)' : '1px solid var(--line)',
              background: username === 'User' ? 'var(--raised)' : 'transparent',
              color: 'var(--ink)',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '0.84rem' }}>
              <Icon name="i-user" size="sm" />
              <span>User Role</span>
            </div>
            <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Participant Study Only</span>
          </button>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: 'var(--bad)',
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Icon name="i-x" size="sm" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-username"
              className="lbl"
              style={{ display: 'block', marginBottom: '6px', fontSize: '0.82rem' }}
            >
              Username
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Admin or User"
                required
                style={{
                  width: '100%',
                  height: '42px',
                  background: 'var(--sunken)',
                  border: '1px solid var(--line)',
                  borderRadius: '10px',
                  padding: '0 12px 0 38px',
                  fontFamily: 'var(--f-body)',
                  fontSize: '0.92rem',
                  color: 'var(--ink)',
                  outline: 'none'
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--faint)',
                  pointerEvents: 'none',
                  display: 'flex'
                }}
              >
                <Icon name="i-user" size="sm" />
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="lbl"
              style={{ display: 'block', marginBottom: '6px', fontSize: '0.82rem' }}
            >
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="auth-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={username.trim().toLowerCase() === 'admin' ? 'No password required for Admin' : 'User@123'}
                required={username.trim().toLowerCase() !== 'admin'}
                style={{
                  width: '100%',
                  height: '42px',
                  background: 'var(--sunken)',
                  border: '1px solid var(--line)',
                  borderRadius: '10px',
                  padding: '0 12px 0 38px',
                  fontFamily: 'var(--f-body)',
                  fontSize: '0.92rem',
                  color: 'var(--ink)',
                  outline: 'none'
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--faint)',
                  pointerEvents: 'none',
                  display: 'flex'
                }}
              >
                <Icon name="i-lock" size="sm" />
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="ibtn primary"
            style={{
              width: '100%',
              height: '44px',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '0.92rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginTop: '4px'
            }}
          >
            <span>Sign In</span>
            <Icon name="i-arrow" />
          </button>
        </form>

        {/* Credentials reminder footnote */}
        <div
          style={{
            borderTop: '1px solid var(--line)',
            paddingTop: '16px',
            fontSize: '0.76rem',
            color: 'var(--faint)',
            lineHeight: 1.5,
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          <div>
            <b style={{ color: 'var(--muted)' }}>Admin credentials:</b> Username: <code>Admin</code> · Password: <code>Admin@123</code>
          </div>
          <div>
            <b style={{ color: 'var(--muted)' }}>User credentials:</b> Username: <code>User</code> · Password: <code>User@123</code>
          </div>
        </div>
      </div>
    </div>
  );
};
