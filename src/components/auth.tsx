/**
 * Email/password authentication UI for Dr Creative Studio.
 * Provides AuthProvider, useAuth, LoginPage, RegisterPage, AccountPage.
 */

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: 'customer' | 'admin';
  createdAt: number;
};

type AuthState = {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

// ---------------------------------------------------------------------------
// API helpers
// ---------------------------------------------------------------------------

class AuthApiError extends Error {
  readonly code: string;
  constructor(code: string, message: string) { super(message); this.code = code; }
}

async function authFetch<T>(path: string, init?: RequestInit): Promise<T> {
  // Build headers first, then spread init WITHOUT its headers key so the
  // X-Requested-With entry is never overwritten by the caller's headers.
  const { headers: callerHeaders, ...restInit } = init ?? {};
  const response = await fetch('/api/auth/' + path, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...restInit,
    headers: { 'X-Requested-With': 'XMLHttpRequest', ...callerHeaders },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const message = (body as { message?: string } | null)?.message ?? 'Request failed.';
    const code = (body as { error?: string } | null)?.error ?? 'ERROR';
    throw new AuthApiError(code, message);
  }
  return body as T;
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  refresh: async () => {},
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const { user: me } = await authFetch<{ user: AuthUser | null }>('me');
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      await authFetch('logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    } finally {
      setUser(null);
    }
  }

  useEffect(() => { void refresh(); }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Shared form utilities
// ---------------------------------------------------------------------------

function FieldError({ message }: { message: string }) {
  return <p className="auth-field-error" role="alert">{message}</p>;
}

function AuthFormWrapper({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="section shell page auth-page">
      <div className="auth-box panel">
        <div className="auth-header">
          <h1 className="auth-title">{title}</h1>
          <p className="muted">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Login page
// ---------------------------------------------------------------------------

export function LoginPage() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await authFetch('login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      await refresh();
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFormWrapper
      title="Sign in"
      subtitle={<>New here? <Link to="/register" state={{ from }}>Create an account ↗</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <FieldError message={error} />}
        <label>
          Email address
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            disabled={busy}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={e => setPassword(e.target.value)}
            disabled={busy}
          />
        </label>
        <button className="button primary full-width" type="submit" disabled={busy || !email || !password}>
          {busy ? 'Signing in…' : 'Sign in →'}
        </button>
      </form>
      <p className="auth-fine-print">
        Demo build — your account is local to this server.{' '}
        <Link to="/">Back to the studio ↗</Link>
      </p>
    </AuthFormWrapper>
  );
}

// ---------------------------------------------------------------------------
// Register page
// ---------------------------------------------------------------------------

export function RegisterPage() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/account';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setBusy(true);
    try {
      await authFetch('register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      await refresh();
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : 'Registration failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFormWrapper
      title="Create an account"
      subtitle={<>Already have one? <Link to="/login" state={{ from }}>Sign in ↗</Link></>}
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <FieldError message={error} />}
        <label>
          Your name
          <input
            type="text"
            autoComplete="name"
            required
            placeholder="As you'd like to be called"
            value={name}
            onChange={e => setName(e.target.value)}
            disabled={busy}
          />
        </label>
        <label>
          Email address
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            disabled={busy}
          />
        </label>
        <label>
          Password <span className="muted">(at least 8 characters)</span>
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={e => setPassword(e.target.value)}
            disabled={busy}
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            disabled={busy}
          />
        </label>
        <button className="button primary full-width" type="submit" disabled={busy || !name || !email || !password || !confirm}>
          {busy ? 'Creating account…' : 'Create account →'}
        </button>
      </form>
      <p className="auth-fine-print">
        Demo build — your account is local to this server.{' '}
        <Link to="/">Back to the studio ↗</Link>
      </p>
    </AuthFormWrapper>
  );
}

// ---------------------------------------------------------------------------
// Account page (shown when signed in)
// ---------------------------------------------------------------------------

export function AccountPage() {
  const { user, loading, logout, refresh } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  if (loading) {
    return (
      <div className="section shell page">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="section shell page">
        <div className="empty">
          <span aria-hidden="true">✳</span>
          <h1 className="page-heading">Sign in to continue.</h1>
          <p>You need an account to access this page.</p>
          <Link className="button primary" to="/login">Sign in ↗</Link>
          <Link className="button" to="/register" style={{ marginLeft: '12px' }}>Create account ↗</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="section shell page">
      <p className="breadcrumbs"><Link to="/">The studio</Link> / Your account</p>
      <p className="eyebrow">Your account</p>
      <h1 className="page-heading">Hello, {user.name}.</h1>
      <div className="account-grid">
        <section className="panel account-details">
          <h2>Account details</h2>
          <dl className="account-dl">
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Role</dt><dd>{user.role === 'admin' ? 'Studio admin' : 'Customer'}</dd></div>
            <div><dt>Member since</dt><dd>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' }).format(user.createdAt)}</dd></div>
          </dl>
          <button className="button" onClick={handleLogout} style={{ marginTop: '20px' }}>
            Sign out
          </button>
        </section>
        <section className="panel">
          <h2>Your orders</h2>
          <p className="muted">Order history will appear here when the production cart and order system are live.</p>
          <p className="fine-print">In the meantime, rehearse the full journey in the <Link to="/simulation">local simulator ↗</Link></p>
        </section>
      </div>
      <div className="account-settings-grid">
        <UpdateNameForm currentName={user.name} onSuccess={refresh} />
        <ChangePasswordForm />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Update name form
// ---------------------------------------------------------------------------

function UpdateNameForm({ currentName, onSuccess }: { currentName: string; onSuccess: () => Promise<void> }) {
  const [name, setName] = useState(currentName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSuccess('');
    if (name.trim() === currentName) { setError('That\'s already your display name.'); return; }
    setBusy(true);
    try {
      await authFetch('account/name', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      await onSuccess();
      setSuccess('Display name updated.');
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : 'Update failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2>Display name</h2>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <FieldError message={error} />}
        {success && <p className="auth-success" role="status">{success}</p>}
        <label>
          Display name
          <input
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={e => { setName(e.target.value); setSuccess(''); }}
            disabled={busy}
          />
        </label>
        <button className="button primary" type="submit" disabled={busy || !name.trim()}>
          {busy ? 'Saving…' : 'Update name'}
        </button>
      </form>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Change password form
// ---------------------------------------------------------------------------

function ChangePasswordForm() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setSuccess('');
    if (next !== confirm) { setError('New passwords do not match.'); return; }
    if (next.length < 8) { setError('New password must be at least 8 characters.'); return; }
    setBusy(true);
    try {
      await authFetch('account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      setCurrent(''); setNext(''); setConfirm('');
      setSuccess('Password changed successfully.');
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : 'Password change failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <h2>Change password</h2>
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <FieldError message={error} />}
        {success && <p className="auth-success" role="status">{success}</p>}
        <label>
          Current password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={current}
            onChange={e => { setCurrent(e.target.value); setSuccess(''); }}
            disabled={busy}
          />
        </label>
        <label>
          New password <span className="muted">(at least 8 characters)</span>
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={next}
            onChange={e => { setNext(e.target.value); setSuccess(''); }}
            disabled={busy}
          />
        </label>
        <label>
          Confirm new password
          <input
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={e => { setConfirm(e.target.value); setSuccess(''); }}
            disabled={busy}
          />
        </label>
        <button className="button primary" type="submit" disabled={busy || !current || !next || !confirm}>
          {busy ? 'Changing…' : 'Change password'}
        </button>
      </form>
    </section>
  );
}
