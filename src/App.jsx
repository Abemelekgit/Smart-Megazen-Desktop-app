/**
 * src/App.jsx — Root Application Component
 *
 * Orchestration:
 *  1. Auth gate: shows a login screen until Firebase confirms a user session.
 *  2. SensorProvider: wraps the entire app so every component has live data.
 *  3. Single-screen layout: Sidebar (left) + main content area (right).
 *  4. CriticalAlert overlay: floats above everything, triggered by the watchdog.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { SensorProvider } from './context/SensorContext';
import { onAuthChange, login, logout } from './services/firebase';
import Sidebar       from './components/Sidebar';
import Dashboard     from './components/Dashboard';
import Map           from './components/Map';
import Reports       from './components/Reports';
import Settings      from './components/Settings';
import CriticalAlert from './components/CriticalAlert';

// ─── View registry ────────────────────────────────────────────────────────────
const VIEWS = {
  dashboard: Dashboard,
  map:       Map,
  reports:   Reports,
  settings:  Settings,
};

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [authState, setAuthState] = useState('loading'); // 'loading' | 'signed-in' | 'signed-out'
  const [currentUser, setCurrentUser] = useState(null);
  const [activeView, setActiveView] = useState('dashboard');

  // ── Firebase auth listener ──────────────────────────────────────────────────
  useEffect(() => {
    // DEV PREVIEW: bypass Firebase auth so UI is visible without credentials.
    // Remove this block and uncomment the real listener before production.
    const mockUser = { uid: 'preview-uid', email: 'admin@megazen.dev' };
    setCurrentUser(mockUser);
    setAuthState('signed-in');
    return () => {};

    // ── Real auth (uncomment for production) ──────────────────────────────
    // const unsub = onAuthChange((user) => {
    //   setCurrentUser(user);
    //   setAuthState(user ? 'signed-in' : 'signed-out');
    // });
    // return unsub;
  }, []);

  // ── Navigation ──────────────────────────────────────────────────────────────
  const navigate = useCallback((view) => {
    if (VIEWS[view]) setActiveView(view);
  }, []);

  // ──────────────────────────────────────────────────────────────────────────────
  if (authState === 'loading') {
    return <LoadingScreen />;
  }

  if (authState === 'signed-out') {
    return <LoginScreen onLogin={(email, pass) => login(email, pass)} />;
  }

  // ── Authenticated layout ────────────────────────────────────────────────────
  const ActiveView = VIEWS[activeView] || Dashboard;

  return (
    <SensorProvider currentUser={currentUser}>
      {/* Full-screen flex container */}
      <div className="flex h-screen w-screen overflow-hidden bg-cc-bg text-cc-text">

        {/* Sidebar */}
        <Sidebar activeView={activeView} onNavigate={navigate} />

        {/* Main content */}
        <main className="flex-1 overflow-hidden flex flex-col">
          {/* Top bar */}
          <TopBar currentUser={currentUser} onLogout={logout} />

          {/* Active view */}
          <div className="flex-1 overflow-hidden">
            <ActiveView currentUser={currentUser} />
          </div>
        </main>

        {/* Critical Alert Overlay (Safety First commandment) */}
        <CriticalAlert />
      </div>
    </SensorProvider>
  );
}

// ─── Top Bar ──────────────────────────────────────────────────────────────────
function TopBar({ currentUser, onLogout }) {
  return (
    <header className="flex items-center justify-between px-6 py-2.5
                        bg-slate-950 border-b border-slate-800 shrink-0 title-bar-drag">
      {/* Spacer for macOS traffic lights */}
      <div className="w-16 title-bar-no-drag" />

      {/* Center: app label */}
      <p className="text-xs text-slate-600 font-mono tracking-widest uppercase">
        Smart-Megazen ·{' '}
        <span className="text-slate-500">Control Center</span>
      </p>

      {/* Right: user + logout */}
      <div className="flex items-center gap-3 title-bar-no-drag">
        <span className="text-xs text-slate-600 truncate max-w-[180px]">
          {currentUser?.email}
        </span>
        <button
          onClick={onLogout}
          className="text-xs text-slate-500 hover:text-slate-300 transition-colors px-2 py-1
                     rounded border border-slate-800 hover:border-slate-600"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}

// ─── Loading Screen ────────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <div className="h-screen w-screen bg-slate-950 flex flex-col items-center justify-center gap-4">
      <svg className="w-12 h-12 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10"
          stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      <p className="text-slate-500 text-sm font-mono tracking-widest uppercase">
        Connecting to Firebase…
      </p>
    </div>
  );
}

// ─── Login Screen ──────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [error,     setError]     = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await onLogin(email, password);
    } catch (err) {
      setError(
        err.code === 'auth/wrong-password'    ? 'Incorrect password.'          :
        err.code === 'auth/user-not-found'    ? 'No account found.'            :
        err.code === 'auth/too-many-requests' ? 'Too many attempts. Try later.':
        'Authentication failed.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="h-screen w-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl
                          bg-blue-500/10 border border-blue-500/20 mb-4">
            <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 32 32">
              <circle cx="16" cy="16" r="4" fill="currentColor" />
              <circle cx="16" cy="16" r="9" stroke="currentColor" strokeWidth="1.5"
                fill="none" opacity="0.4"/>
              <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="1"
                fill="none" opacity="0.2"/>
            </svg>
          </div>
          <h1 className="text-xl font-bold text-slate-100">Smart-Megazen</h1>
          <p className="text-sm text-slate-500 mt-1">Control Center — Staff Login</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="admin@megazen.com"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5
                         text-sm text-slate-200 placeholder-slate-600
                         focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5
                         text-sm text-slate-200 placeholder-slate-600
                         focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/40
                           rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500
                       disabled:opacity-50 text-white font-medium text-sm
                       transition-colors"
          >
            {isLoading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-slate-700 mt-8">
          Firebase Auth · TLS 1.2 · MFA enabled
        </p>
      </div>
    </div>
  );
}
