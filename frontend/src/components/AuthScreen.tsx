import React, { useState } from 'react';
import { useAuth } from '../store/AuthContext';

const AuthScreen: React.FC = () => {
  const { signInUser, signUpUser } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      if (mode === 'signup') {
        await signUpUser(name, email, password);
      } else {
        await signInUser(email, password);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg)', color: 'var(--text-primary)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }}>
      <form onSubmit={submit} style={{
        width: 380, maxWidth: '100%', background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 8, padding: 20, boxShadow: '0 18px 45px rgba(13,13,13,0.08)',
      }}>
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.4px' }}>
            Carta<span style={{ color: 'var(--green)' }}>Trade</span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            {mode === 'signin' ? 'Sign in to your paper trading account' : 'Create your paper trading account'}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
          {(['signin', 'signup'] as const).map(nextMode => (
            <button
              key={nextMode}
              type="button"
              onClick={() => setMode(nextMode)}
              style={{
                height: 32, borderRadius: 5, border: `1px solid ${mode === nextMode ? 'var(--text-primary)' : 'var(--border)'}`,
                background: mode === nextMode ? 'var(--text-primary)' : 'var(--surface)',
                color: mode === nextMode ? 'var(--surface)' : 'var(--text-secondary)',
                fontWeight: 600,
              }}
            >
              {nextMode === 'signin' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gap: 10 }}>
          {mode === 'signup' && (
            <AuthInput label="Name" value={name} onChange={setName} autoComplete="name" />
          )}
          <AuthInput label="Email" value={email} onChange={setEmail} autoComplete="email" />
          <AuthInput label="Password" value={password} onChange={setPassword} type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} />
        </div>

        {error && (
          <div style={{ marginTop: 12, fontSize: 11, color: 'var(--red)' }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          style={{
            width: '100%', height: 36, border: 'none', borderRadius: 5, marginTop: 16,
            background: 'var(--green)', color: '#fff', fontWeight: 700,
            opacity: submitting ? 0.7 : 1,
          }}
        >
          {submitting ? 'Please wait...' : mode === 'signin' ? 'Sign In' : 'Create Account'}
        </button>

        <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          New accounts start with ₹10,00,000 paper balance after signup.
        </div>
      </form>
    </div>
  );
};

interface AuthInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
}

const AuthInput: React.FC<AuthInputProps> = ({ label, value, onChange, type = 'text', autoComplete }) => (
  <label style={{ display: 'grid', gap: 5, fontSize: 11, color: 'var(--text-muted)' }}>
    {label}
    <input
      type={type}
      value={value}
      autoComplete={autoComplete}
      onChange={event => onChange(event.target.value)}
      style={{
        height: 34, border: '1px solid var(--border)', borderRadius: 5,
        background: 'var(--input-bg)', color: 'var(--text-primary)', padding: '0 10px',
      }}
    />
  </label>
);

export default AuthScreen;
