/**
 * src/components/CriticalAlert.jsx
 *
 * Full-screen overlay that fires when a node goes OFFLINE or breaches
 * a threshold. Implements the "Safety First" commandment from the Project Bible.
 * The visual is impossible to miss — a red-pulsing banner with node details.
 */

import React from 'react';
import { useSensors } from '../context/SensorContext';
import { NodeStatus } from '../constants/nodeStatus';

/**
 * Returns a human-readable reason for the alert.
 */
function alertReason(node) {
  if (node.status === NodeStatus.OFFLINE) {
    const mins = node.lastSeenMs != null
      ? Math.floor(node.lastSeenMs / 60000)
      : '?';
    return `Node silent for ${mins}+ min — possible power/network failure`;
  }
  const reasons = [];
  if (node.humidity    != null && node.humidity    > node.thresholds.maxHumidity) {
    reasons.push(`Humidity ${node.humidity}% > limit ${node.thresholds.maxHumidity}%`);
  }
  if (node.temperature != null && node.temperature > node.thresholds.maxTemp) {
    reasons.push(`Temp ${node.temperature}°C > limit ${node.thresholds.maxTemp}°C`);
  }
  if (node.temperature != null && node.temperature < node.thresholds.minTemp) {
    reasons.push(`Temp ${node.temperature}°C < floor ${node.thresholds.minTemp}°C`);
  }
  return reasons.join(' · ') || 'Threshold exceeded';
}

export default function CriticalAlert() {
  const { isCriticalAlert, criticalNodes, dismissCriticalAlert } = useSensors();

  if (!isCriticalAlert || criticalNodes.length === 0) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label="Critical sensor alert"
      className="fixed inset-0 z-50 flex items-start justify-center pt-6 px-4
                 bg-black/60 backdrop-blur-sm animate-fadeIn"
    >
      {/* Alert card */}
      <div className="w-full max-w-2xl bg-slate-900 border-2 border-red-500
                      rounded-2xl shadow-2xl shadow-red-900/50 animate-critical overflow-hidden">

        {/* Header */}
        <div className="flex items-center gap-3 bg-red-600/20 border-b border-red-500/30 px-5 py-4">
          {/* Pulsing dot */}
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full rounded-full
                             bg-red-400 opacity-75 animate-ping" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
          </span>
          <h2 className="text-red-400 font-bold text-lg tracking-wide uppercase">
            ⚠ Critical Alert — {criticalNodes.length} Node{criticalNodes.length > 1 ? 's' : ''}
          </h2>
          <span className="ml-auto text-xs text-slate-500 font-mono">
            {new Date().toLocaleTimeString()}
          </span>
        </div>

        {/* Node list */}
        <ul className="divide-y divide-slate-800 max-h-72 overflow-y-auto">
          {criticalNodes.map((node) => (
            <li key={node.id} className="flex items-start gap-4 px-5 py-3">
              <div className="mt-0.5">
                <span className={`cc-badge ${
                  node.status === NodeStatus.OFFLINE
                    ? 'bg-slate-700 text-slate-400'
                    : 'bg-red-900/60 text-red-400'
                }`}>
                  {node.status}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-100 truncate">
                  {node.name}
                  <span className="ml-2 text-xs text-slate-500 font-normal">{node.id}</span>
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{alertReason(node)}</p>
              </div>
              {/* Quick metrics */}
              {node.status !== NodeStatus.OFFLINE && (
                <div className="text-right shrink-0 text-xs font-mono">
                  <p className="text-blue-400">{node.temperature ?? '--'}°C</p>
                  <p className={node.humidity > node.thresholds?.maxHumidity
                    ? 'text-red-400' : 'text-emerald-400'}>
                    {node.humidity ?? '--'}%
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>

        {/* Footer actions */}
        <div className="flex items-center justify-between px-5 py-3
                        bg-slate-950 border-t border-slate-800">
          <p className="text-xs text-slate-500">
            Investigate immediately — perishable commodities may be at risk.
          </p>
          <button
            onClick={dismissCriticalAlert}
            className="px-4 py-1.5 text-sm rounded-lg bg-red-600 hover:bg-red-500
                       text-white font-medium transition-colors"
          >
            Acknowledge
          </button>
        </div>
      </div>
    </div>
  );
}
