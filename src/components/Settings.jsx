/**
 * src/components/Settings.jsx
 *
 * Node configuration panel.
 * Allows admins to rename nodes and update their alert thresholds.
 * Writes are persisted to Firebase /users/{uid}/config/thresholds/{nodeId}.
 */

import React, { useState, useEffect } from 'react';
import { useSensors } from '../context/SensorContext';
import { NodeStatus } from '../constants/nodeStatus';
import { setNodeThresholds } from '../services/firebase';

const HEARTBEAT_TIMEOUT_MS = Number(
  import.meta.env.VITE_HEARTBEAT_TIMEOUT_SECONDS || 60
) * 1000;

export default function Settings({ currentUser }) {
  const { processedNodes, userConfig } = useSensors();
  const [active, setActive]   = useState(null);
  const [form,   setForm]     = useState({});
  const [saving, setSaving]   = useState(false);
  const [saved,  setSaved]    = useState(false);

  // Load defaults when a node is selected
  useEffect(() => {
    if (!active) return;
    const node = processedNodes.find((n) => n.id === active);
    if (node) {
      setForm({ ...node.thresholds });
      setSaved(false);
    }
  }, [active, processedNodes]);

  async function handleSave() {
    if (!currentUser?.uid || !active) return;
    setSaving(true);
    try {
      await setNodeThresholds(currentUser.uid, active, {
        maxHumidity: Number(form.maxHumidity),
        minTemp:     Number(form.minTemp),
        maxTemp:     Number(form.maxTemp),
        minBattery:  Number(form.minBattery),
      });
      setSaved(true);
    } catch (err) {
      console.error('[Settings] Failed to save thresholds:', err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col h-full animate-fadeIn">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-800 shrink-0">
        <h1 className="text-xl font-bold text-slate-100">Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure node thresholds and system-wide alert parameters
        </p>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* ── Node List ──────────────────────────────────────────────────────── */}
        <div className="w-60 shrink-0 border-r border-slate-800 overflow-y-auto p-3">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-2">
            Nodes
          </p>
          {processedNodes.length === 0 && (
            <p className="text-xs text-slate-700 px-2">No nodes found.</p>
          )}
          {processedNodes.map((node) => (
            <button
              key={node.id}
              onClick={() => setActive(node.id)}
              className={`w-full text-left px-3 py-2 rounded-lg mb-1
                          flex items-center gap-2 transition-colors ${
                active === node.id
                  ? 'bg-blue-500/10 border border-blue-500/20 text-blue-400'
                  : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${
                node.status === NodeStatus.ONLINE   ? 'bg-emerald-500' :
                node.status === NodeStatus.WARNING  ? 'bg-amber-500'   :
                node.status === NodeStatus.CRITICAL ? 'bg-red-500'     :
                                                      'bg-slate-600'
              }`} />
              <div className="min-w-0">
                <p className="text-xs font-medium truncate text-slate-200">{node.name}</p>
                <p className="text-[10px] text-slate-600 font-mono">{node.id}</p>
              </div>
            </button>
          ))}
        </div>

        {/* ── Config Panel ───────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-6">
          {!active ? (
            <div className="h-full flex items-center justify-center text-slate-600 text-sm">
              Select a node from the left panel to configure its thresholds.
            </div>
          ) : (
            <ThresholdForm
              nodeId={active}
              form={form}
              setForm={setForm}
              saving={saving}
              saved={saved}
              onSave={handleSave}
              currentUser={currentUser}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Threshold Form ───────────────────────────────────────────────────────────
function ThresholdForm({ nodeId, form, setForm, saving, saved, onSave, currentUser }) {
  const node = null; // We only need the form values

  function field(key, label, unit, note) {
    return (
      <div>
        <label className="block text-xs font-medium text-slate-400 mb-1">{label}</label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={form[key] ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            className="w-32 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2
                       text-sm text-slate-200 focus:outline-none focus:border-blue-500
                       font-mono"
          />
          <span className="text-sm text-slate-500">{unit}</span>
        </div>
        {note && <p className="text-xs text-slate-600 mt-1">{note}</p>}
      </div>
    );
  }

  return (
    <div className="max-w-lg space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Node Configuration</h2>
          <p className="text-xs text-slate-500 font-mono mt-0.5">{nodeId}</p>
        </div>
        {!currentUser && (
          <span className="cc-badge bg-amber-900/40 text-amber-400">
            Sign in to save changes
          </span>
        )}
      </div>

      {/* Thresholds */}
      <div className="cc-card space-y-4">
        <p className="text-sm font-semibold text-slate-300 mb-2">Alert Thresholds</p>
        {field('maxHumidity', 'Max Humidity', '%',   'Alert fires when humidity exceeds this value.')}
        {field('minTemp',     'Min Temperature', '°C', 'Alert fires when temp drops below this floor.')}
        {field('maxTemp',     'Max Temperature', '°C', 'Alert fires when temp exceeds this ceiling.')}
        {field('minBattery',  'Low Battery Warning', '%', 'Warning badge shows when battery ≤ this level.')}
      </div>

      {/* Heartbeat info */}
      <div className="cc-card border-slate-700/50">
        <p className="text-sm font-semibold text-slate-300 mb-2">Offline Detection</p>
        <p className="text-xs text-slate-500">
          A node is marked <span className="text-slate-400 font-mono">OFFLINE</span> if
          no reading is received within{' '}
          <span className="text-blue-400 font-mono">
            {HEARTBEAT_TIMEOUT_MS / 1000}s
          </span>.
          Change <code className="text-emerald-400">VITE_HEARTBEAT_TIMEOUT_SECONDS</code>{' '}
          in <code className="text-emerd-400">.env.local</code> to adjust this globally.
        </p>
      </div>

      {/* Save */}
      <div className="flex items-center gap-3">
        <button
          onClick={onSave}
          disabled={saving || !currentUser}
          className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40
                     text-white text-sm font-medium transition-colors"
        >
          {saving ? 'Saving…' : 'Save Thresholds'}
        </button>
        {saved && (
          <span className="text-sm text-emerald-400 animate-fadeIn">
            ✓ Saved to Firebase
          </span>
        )}
      </div>
    </div>
  );
}
