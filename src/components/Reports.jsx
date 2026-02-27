/**
 * src/components/Reports.jsx
 *
 * PDF compliance certificate generation engine — Phase 2 feature.
 * Phase 1: Shows the UI shell with a "Coming in Phase 2" placeholder
 *          and a quick stats summary read-out.
 */

import React, { useState } from 'react';
import { useSensors, NodeStatus } from '../context/SensorContext';
import { fetchNodeLogs } from '../services/firebase';

export default function Reports() {
  const { processedNodes, stats } = useSensors();
  const [generating, setGenerating] = useState(false);
  const [selectedNode, setSelectedNode] = useState('all');

  async function handleGenerateReport() {
    setGenerating(true);
    try {
      // Request a save dialog via the IPC bridge
      const result = await window.megazen?.saveReport(
        `megazen-report-${new Date().toISOString().slice(0, 10)}.pdf`
      );
      if (!result?.canceled && result?.filePath) {
        // TODO Phase 2: use jsPDF / pdfkit to write the PDF to result.filePath
        console.info('[Reports] Would write PDF to:', result.filePath);
      }
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="flex flex-col h-full animate-fadeIn">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-800 shrink-0">
        <h1 className="text-xl font-bold text-slate-100">Compliance Reports</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Generate PDF certificates for buyers and regulatory bodies
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Phase 2 Banner */}
        <div className="cc-card border-blue-500/20 bg-blue-900/10">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
              <span className="text-blue-400 text-lg">📋</span>
            </div>
            <div>
              <p className="font-semibold text-slate-200">Report Engine — Phase 2</p>
              <p className="text-sm text-slate-500 mt-1">
                Full PDF generation with historical trend charts, threshold audit trails,
                and digital signatures will be available in Phase 2 (Weeks 3–4).
              </p>
            </div>
          </div>
        </div>

        {/* Current snapshot */}
        <div>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Current Warehouse Snapshot
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <SnapshotCard
              label="Total Nodes"
              value={stats.totalNodes}
              icon="📡"
            />
            <SnapshotCard
              label="Avg Relative Humidity"
              value={stats.avgHumidity != null ? `${stats.avgHumidity}%` : '—'}
              icon="💧"
              sub="Target: < 60% RH"
              warn={stats.avgHumidity > 55}
            />
            <SnapshotCard
              label="Avg Temperature"
              value={stats.avgTemperature != null ? `${stats.avgTemperature}°C` : '—'}
              icon="🌡"
              sub="Range: 10–35°C"
            />
            <SnapshotCard
              label="System Health"
              value={stats.criticalCount + stats.offlineCount === 0 ? 'COMPLIANT' : 'AT RISK'}
              icon={stats.criticalCount + stats.offlineCount === 0 ? '✅' : '⚠️'}
              warn={stats.criticalCount + stats.offlineCount > 0}
            />
          </div>
        </div>

        {/* Node selector + generate button */}
        <div className="cc-card">
          <h2 className="text-sm font-semibold text-slate-300 mb-4">Generate Report</h2>
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={selectedNode}
              onChange={(e) => setSelectedNode(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2
                         text-sm text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Nodes (Warehouse Summary)</option>
              {processedNodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name} ({n.id})
                </option>
              ))}
            </select>

            <button
              onClick={handleGenerateReport}
              disabled={generating}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50
                         text-white text-sm font-medium transition-colors flex items-center gap-2"
            >
              {generating ? (
                <>
                  <span className="animate-spin">⟳</span> Generating…
                </>
              ) : (
                <>📄 Export PDF</>
              )}
            </button>
          </div>
          <p className="text-xs text-slate-600 mt-3">
            Phase 2 will pull historical data from Firebase <code>/logs/</code> to generate
            7-day and 30-day trend summaries with per-reading timestamps.
          </p>
        </div>
      </div>
    </div>
  );
}

function SnapshotCard({ label, value, icon, sub, warn }) {
  return (
    <div className={`cc-card ${warn ? 'border-amber-600/30' : ''}`}>
      <div className="flex items-center gap-2 mb-1">
        <span>{icon}</span>
        <p className="text-xs text-slate-500 uppercase tracking-wider">{label}</p>
      </div>
      <p className={`text-2xl font-bold ${warn ? 'text-amber-400' : 'text-slate-100'}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-slate-600 mt-0.5">{sub}</p>}
    </div>
  );
}
