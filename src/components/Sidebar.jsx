/**
 * src/components/Sidebar.jsx
 *
 * Fixed vertical navigation for the Control Center.
 * Routes: Dashboard · Map · Reports · Settings
 */

import React from 'react';
import { useSensors } from '../context/SensorContext';
import { NodeStatus } from '../constants/nodeStatus';

// ─── Icons (inline SVG — no icon library dependency) ─────────────────────────
const icons = {
  dashboard: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  ),
  map: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z" />
    </svg>
  ),
  reports: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 14.25h.008v.008H6.75v-.008zm0 3h.008v.008H6.75v-.008zm0-6h.008v.008H6.75v-.008z" />
    </svg>
  ),
  settings: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round"
        d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  logo: (
    <svg className="w-7 h-7" fill="none" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="4" fill="#3b82f6" />
      <circle cx="16" cy="16" r="9" stroke="#3b82f6" strokeWidth="1.5" fill="none" opacity="0.4"/>
      <circle cx="16" cy="16" r="14" stroke="#3b82f6" strokeWidth="1" fill="none" opacity="0.2"/>
      <line x1="16" y1="2"  x2="16" y2="7"  stroke="#10b981" strokeWidth="2" strokeLinecap="round"/>
      <line x1="16" y1="25" x2="16" y2="30" stroke="#10b981" strokeWidth="2" strokeLinecap="round"/>
      <line x1="2"  y1="16" x2="7"  y2="16" stroke="#10b981" strokeWidth="2" strokeLinecap="round"/>
      <line x1="25" y1="16" x2="30" y2="16" stroke="#10b981" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  ),
};

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: icons.dashboard },
  { id: 'map',       label: 'Heatmap',   icon: icons.map       },
  { id: 'reports',   label: 'Reports',   icon: icons.reports   },
  { id: 'settings',  label: 'Settings',  icon: icons.settings  },
];

export default function Sidebar({ activeView, onNavigate }) {
  const { stats, isCriticalAlert } = useSensors();

  return (
    <aside className="flex flex-col w-60 shrink-0 h-full bg-slate-900
                      border-r border-slate-800 select-none">
      {/* ── Branding ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-800
                      title-bar-drag">
        <div className="title-bar-no-drag">
          {icons.logo}
        </div>
        <div className="title-bar-no-drag">
          <p className="text-slate-100 font-bold text-sm leading-tight">Smart-Megazen</p>
          <p className="text-slate-500 text-xs">Control Center</p>
        </div>
      </div>

      {/* ── Status Summary ───────────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-b border-slate-800">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
          System Status
        </p>
        <div className="grid grid-cols-3 gap-2 text-center">
          <StatPill label="Online"   value={stats.onlineCount}   color="text-emerald-400" />
          <StatPill label="Critical" value={stats.criticalCount} color="text-red-400"
            pulse={isCriticalAlert} />
          <StatPill label="Offline"  value={stats.offlineCount}  color="text-slate-400" />
        </div>
      </div>

      {/* ── Navigation ───────────────────────────────────────────────────────── */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`nav-item w-full text-left ${activeView === item.id ? 'active' : ''}`}
          >
            {item.icon}
            <span className="text-sm font-medium">{item.label}</span>
            {/* Badge: show alert count on Dashboard if critical */}
            {item.id === 'dashboard' && isCriticalAlert && stats.criticalCount > 0 && (
              <span className="ml-auto cc-badge bg-red-900/60 text-red-400 animate-pulse-slow">
                {stats.criticalCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <div className="px-4 py-3 border-t border-slate-800">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full
                             bg-emerald-400 opacity-75 animate-ping-slow" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span className="text-xs text-slate-500">
            {stats.totalNodes} node{stats.totalNodes !== 1 ? 's' : ''} registered
          </span>
        </div>
        <p className="text-[10px] text-slate-700 mt-1">v{import.meta.env.VITE_APP_VERSION || '1.0.0'}</p>
      </div>
    </aside>
  );
}

// ─── Sub-component ────────────────────────────────────────────────────────────
function StatPill({ label, value, color, pulse = false }) {
  return (
    <div className="bg-slate-800/60 rounded-lg py-1.5">
      <p className={`text-lg font-bold tabular-nums ${color} ${pulse ? 'animate-pulse' : ''}`}>
        {value}
      </p>
      <p className="text-[10px] text-slate-600 leading-tight">{label}</p>
    </div>
  );
}
