import React, { useState, useRef, useEffect } from 'react';
import { HeroPuzzleIllustration } from '../../components/common/HeroPuzzleIllustration';
import { Icon } from '../../components/common/Icon';
import { AuthService, AuthUser } from '../../core/auth/auth-service';

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
}

const ROLE_OPTIONS = [
  { value: 'user' as const, label: 'Participant', desc: 'Take the visual analogy study', icon: 'i-user' as const },
  { value: 'admin' as const, label: 'Admin (Researcher)', desc: 'View results, analytics & problem sets', icon: 'i-shield' as const },
];

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [role, setRole] = useState<'user' | 'admin' | ''>('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const selectedOption = ROLE_OPTIONS.find((o) => o.value === role) || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;
    setLoading(true);
    try {
      const username = role === 'admin' ? 'Admin' : 'User';
      const res = await AuthService.loginAsync(username, '');
      if (res.success && res.user) {
        onLoginSuccess(res.user);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '72px auto', width: '100%', padding: '0 16px' }}>
      <div
        className="panel"
        style={{
          borderRadius: '18px',
          padding: '28px 24px',
          boxShadow: 'none',
          border: '1px solid var(--line)',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ margin: '0 auto 10px', display: 'inline-flex' }}>
            <HeroPuzzleIllustration size={48} idPrefix="auth" />
          </div>
          <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem', fontWeight: 600 }}>
            Transformation Lab
          </h2>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.84rem' }}>
            Select a role to continue
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div ref={dropdownRef} style={{ position: 'relative' }}>
            <label className="lbl" style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem' }}>
              Sign in as
            </label>

            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
              style={{
                width: '100%',
                height: '44px',
                background: 'var(--sunken)',
                border: open ? '1px solid var(--accent)' : '1px solid var(--line)',
                borderRadius: '10px',
                padding: '0 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                color: selectedOption ? 'var(--ink)' : 'var(--faint)',
                fontFamily: 'var(--f-body)',
                fontSize: '0.92rem',
                cursor: 'pointer',
                transition: 'border-color 0.15s ease'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                {selectedOption && <Icon name={selectedOption.icon} size="sm" style={{ color: 'var(--accent)' }} />}
                <span style={{ fontWeight: selectedOption ? 500 : 400 }}>
                  {selectedOption ? selectedOption.label : 'Choose a role...'}
                </span>
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  color: 'var(--muted)',
                  transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.15s ease',
                  flexShrink: 0
                }}
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {open && (
              <div
                role="listbox"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  right: 0,
                  background: 'var(--panel)',
                  border: '1px solid var(--line-strong, var(--line))',
                  borderRadius: '12px',
                  padding: '6px',
                  boxShadow: '0 12px 28px rgba(0, 0, 0, 0.24)',
                  zIndex: 50,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px'
                }}
              >
                {ROLE_OPTIONS.map((opt) => {
                  const isSelected = role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setRole(opt.value);
                        setOpen(false);
                      }}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        background: isSelected ? 'var(--sunken)' : 'transparent',
                        color: 'var(--ink)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px'
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Icon name={opt.icon} size="sm" style={{ color: isSelected ? 'var(--accent)' : 'var(--muted)' }} />
                        <span>
                          <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>{opt.label}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>{opt.desc}</div>
                        </span>
                      </span>
                      {isSelected && <Icon name="i-check" size="sm" style={{ color: 'var(--accent)' }} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="ibtn primary"
            disabled={!role || loading}
            style={{
              width: '100%',
              height: '42px',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              cursor: !role || loading ? 'default' : 'pointer'
            }}
          >
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            <Icon name="i-arrow" size="sm" />
          </button>
        </form>
      </div>
    </div>
  );
};
