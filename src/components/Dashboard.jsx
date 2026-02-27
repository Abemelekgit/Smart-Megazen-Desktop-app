/**
 * src/components/Dashboard.jsx
 *
 * The main landing view — Phase 1 "Pulse" screen.
 * Shows: KPI summary bar + live SensorGrid + last-updated timestamp.
 */

import React, { useMemo } from 'react';
import { useSensors } from '../context/SensorContext';
import { NodeStatus } from '../constants/nodeStatus';
import SensorGrid from './SensorGrid';

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, unit, sub, color = 'text-blue-400' }) {
  return (
    <div className="cc-card flex flex-col gap-1">
      <p className="text-xs text-slate-500 uppercase tracking-wider">{label}</p>
      <p className={`text-3xl font-bold tabular-nums ${color}`}>
        {value ?? <span className="text-slate-700">—</span>}
        {value != null && unit && (
          <span className="text-lg font-normal text-slate-500 ml-1">{unit}</span>
        )}
      </p>
      {sub && <p className="text-xs text-slate-600">{sub}</p>}
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { stats, processedNodes, isCriticalAlert } = useSensors();

  const lastUpdated = useMemo(() => {
    const ts = processedNodes.reduce((max, n) => Math.max(max, n.timestamp || 0), 0);
    return ts > 0 ? new Date(ts).toLocaleTimeString() : null;
  }, [processedNodes]);

  const systemHealth = useMemo(() => {
    if (stats.totalNodes === 0) return { label: 'No Nodes', color: 'text-slate-500' };
    if (stats.offlineCount > 0 || stats.criticalCount > 0)
      return { label: 'At Risk',  color: 'text-red-400'      };
    return { label: 'All Clear',  color: 'text-emerald-400'  };
  }, [stats]);

  return (
    <div className="flex flex-col h-full overflow-hidden animate-fadeIn">
      {/* ── Header ────────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-100 tracking-tight">
            Operations Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time environmental monitoring · Phase 1 — Pulse
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-slate-600 font-mono">
              Last reading: {lastUpdated}
            </span>
          )}
          {/* Live indicator */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full
                          bg-emerald-500/10 border border-emerald-500/20">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full
                               bg-emerald-400 opacity-75 animate-ping-slow" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-xs text-emerald-400 font-medium">LIVE</span>
          </div>
        </div>
      </div>

      {/* ── KPI Bar ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 px-6 py-4 shrink-0">
        <KpiCard
          label="System Health"
          value={systemHealth.label}
          color={`${systemHealth.color} text-2xl`}
        />
        <KpiCard
          label="Total Nodes"
          value={stats.totalNodes}
          color="text-blue-400"
          sub="registered"
        />
        <KpiCard
          label="Online"
          value={stats.onlineCount}
          color="text-emerald-400"
          sub={`${stats.offlineCount} offline`}
        />
        <KpiCard
          label="Avg Humidity"
          value={stats.avgHumidity}
          unit="%"
          color={stats.avgHumidity > 55 ? 'text-amber-400' : 'text-blue-400'}
          sub="target: < 60% RH"
        />
        <KpiCard
          label="Avg Temperature"
          value={stats.avgTemperature}
          unit="°C"
          color="text-blue-400"
          sub="range: 10–35°C"
        />
      </div>

      {/* ── Alert Banner (when not using CriticalAlert overlay) ──────────────── */}
      {isCriticalAlert && (
        <div className="mx-6 mb-2 px-4 py-2 rounded-lg bg-red-900/30 border border-red-700/40
                        flex items-center gap-2 text-sm text-red-400 shrink-0">
          <span className="animate-pulse">●</span>
          <span>
            <strong>{stats.criticalCount + stats.offlineCount} node(s)</strong> require immediate attention.
            Check the sensor grid below.
          </span>
        </div>
      )}

      {/* ── Sensor Grid (scrollable) ──────────────────────────────────────────── */}
      <div className="flex-1 overflow-hidden px-6 pb-6">
        <SensorGrid />
      </div>
    </div>
  );
}
