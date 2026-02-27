/**
 * src/components/Map.jsx
 *
 * Interactive Warehouse Heatmap — Phase 3 (placeholder for Phase 1).
 *
 * Architecture:
 *  - SVG overlay renders a floor-plan grid.
 *  - Each cell corresponds to a node placed at (gridX, gridY).
 *  - Cell color is a linear interpolation from emerald→amber→red based on humidity.
 *  - Phase 3 will replace the default grid with an imported SVG floor-plan.
 */

import React, { useMemo, useState } from 'react';
import { useSensors } from '../context/SensorContext';
import { NodeStatus } from '../constants/nodeStatus';

// ─── Color scale: humidity 0–100% → emerald → amber → red ─────────────────────
function humidityToColor(humidity, maxHumidity = 60) {
  if (humidity == null) return '#1e293b'; // slate-800 — no data
  const ratio = Math.min(humidity / maxHumidity, 1.0);
  if (ratio < 0.5) {
    // emerald (#10b981) → amber (#f59e0b)
    const t = ratio * 2;
    const r = Math.round(16  + (245 - 16)  * t);
    const g = Math.round(185 + (158 - 185) * t);
    const b = Math.round(129 + (11  - 129) * t);
    return `rgb(${r},${g},${b})`;
  } else {
    // amber (#f59e0b) → red (#ef4444)
    const t = (ratio - 0.5) * 2;
    const r = Math.round(245 + (239 - 245) * t);
    const g = Math.round(158 + (68  - 158) * t);
    const b = Math.round(11  + (68  - 11)  * t);
    return `rgb(${r},${g},${b})`;
  }
}

// ─── Default layout: distribute nodes in a 5-column grid ──────────────────────
function buildLayout(nodes) {
  const COLS = 5;
  const CELL = 90; // px per grid cell
  const GAP  = 12;
  return nodes.map((node, i) => ({
    ...node,
    gx: (i % COLS) * (CELL + GAP),
    gy: Math.floor(i / COLS) * (CELL + GAP),
    cellSize: CELL,
  }));
}

// ─── Map Component ────────────────────────────────────────────────────────────
export default function Map() {
  const { processedNodes } = useSensors();
  const [hovered, setHovered] = useState(null);
  const [tooltip, setTooltip] = useState({ x: 0, y: 0 });

  const layout = useMemo(() => buildLayout(processedNodes), [processedNodes]);

  const COLS           = 5;
  const CELL           = 90;
  const GAP            = 12;
  const svgWidth       = COLS * (CELL + GAP) - GAP + 20;
  const rows           = Math.ceil(processedNodes.length / COLS);
  const svgHeight      = rows * (CELL + GAP) - GAP + 20;

  const hoveredNode = hovered ? processedNodes.find((n) => n.id === hovered) : null;

  return (
    <div className="flex flex-col h-full animate-fadeIn">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-800 shrink-0">
        <h1 className="text-xl font-bold text-slate-100">Warehouse Heatmap</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Color intensity = relative humidity · Click a node for details
        </p>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* ── SVG Canvas ─────────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-auto p-6">
          {/* Phase label */}
          <div className="mb-4 inline-flex items-center gap-2 px-3 py-1.5
                          rounded-full bg-blue-500/10 border border-blue-500/20 text-xs text-blue-400">
            <span className="font-bold">Phase 3</span>
            <span className="text-slate-500">·</span>
            <span>Replace this grid with your imported warehouse SVG floor-plan</span>
          </div>

          {processedNodes.length === 0 ? (
            <div className="flex items-center justify-center h-64 text-slate-600 text-sm">
              No nodes registered yet.
            </div>
          ) : (
            <svg
              width={svgWidth}
              height={svgHeight}
              className="overflow-visible"
              style={{ minWidth: svgWidth }}
            >
              {/* Defs: blur filter for glow effect */}
              <defs>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Grid cells */}
              {layout.map((node) => {
                const color   = node.status === NodeStatus.OFFLINE
                  ? '#1e293b'
                  : humidityToColor(node.humidity, node.thresholds?.maxHumidity || 60);
                const isHov   = hovered === node.id;
                const isCrit  = node.status === NodeStatus.CRITICAL || node.status === NodeStatus.OFFLINE;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.gx}, ${node.gy})`}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={(e) => {
                      setHovered(node.id);
                      const rect = e.currentTarget.closest('svg').getBoundingClientRect();
                      setTooltip({ x: node.gx + CELL + 8, y: node.gy });
                    }}
                    onMouseLeave={() => setHovered(null)}
                  >
                    {/* Cell background */}
                    <rect
                      width={CELL}
                      height={CELL}
                      rx={8}
                      fill={color}
                      opacity={node.status === NodeStatus.OFFLINE ? 0.3 : 0.85}
                      filter={isHov ? 'url(#glow)' : undefined}
                      stroke={isCrit ? '#ef4444' : isHov ? '#3b82f6' : 'none'}
                      strokeWidth={isCrit ? 2 : 1.5}
                    />

                    {/* OFFLINE overlay */}
                    {node.status === NodeStatus.OFFLINE && (
                      <text x={CELL / 2} y={CELL / 2 + 4}
                        textAnchor="middle" fill="#475569" fontSize={11} fontFamily="monospace">
                        OFFLINE
                      </text>
                    )}

                    {/* Humidity value (main metric) */}
                    {node.status !== NodeStatus.OFFLINE && node.humidity != null && (
                      <text x={CELL / 2} y={CELL / 2 - 4}
                        textAnchor="middle" fill="white" fontSize={22}
                        fontWeight="bold" fontFamily="monospace"
                        style={{ textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>
                        {node.humidity}%
                      </text>
                    )}

                    {/* Temperature sub-label */}
                    {node.status !== NodeStatus.OFFLINE && node.temperature != null && (
                      <text x={CELL / 2} y={CELL / 2 + 14}
                        textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize={11}
                        fontFamily="monospace">
                        {node.temperature}°C
                      </text>
                    )}

                    {/* Node ID label */}
                    <text x={CELL / 2} y={CELL - 8}
                      textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize={9}
                      fontFamily="monospace">
                      {node.id}
                    </text>

                    {/* Critical pulse ring */}
                    {isCrit && node.status !== NodeStatus.OFFLINE && (
                      <circle
                        cx={CELL - 10} cy={10} r={5}
                        fill="#ef4444"
                        opacity={0.9}
                      />
                    )}
                  </g>
                );
              })}

              {/* Tooltip (if hovered) */}
              {hoveredNode && (
                <g transform={`translate(${tooltip.x}, ${tooltip.y})`}>
                  <rect x={0} y={0} width={160} height={90} rx={8}
                    fill="#0f172a" stroke="#334155" strokeWidth={1} />
                  <text x={10} y={20} fill="#e2e8f0" fontSize={12} fontWeight="bold">
                    {hoveredNode.name}
                  </text>
                  <text x={10} y={36} fill="#94a3b8" fontSize={10}>{hoveredNode.id}</text>
                  <text x={10} y={54} fill="#3b82f6" fontSize={11}>
                    🌡 {hoveredNode.temperature ?? '—'}°C
                  </text>
                  <text x={80} y={54} fill="#10b981" fontSize={11}>
                    💧 {hoveredNode.humidity ?? '—'}%
                  </text>
                  <text x={10} y={72} fill="#f59e0b" fontSize={11}>
                    🔋 {hoveredNode.battery ?? '—'}%
                  </text>
                  <text x={80} y={72} fill="#64748b" fontSize={11}>
                    {hoveredNode.status}
                  </text>
                </g>
              )}
            </svg>
          )}
        </div>

        {/* ── Legend ──────────────────────────────────────────────────────────── */}
        <div className="w-52 shrink-0 border-l border-slate-800 p-5 flex flex-col gap-5">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Humidity Scale
            </p>
            <div className="w-full h-5 rounded-full overflow-hidden"
              style={{ background: 'linear-gradient(to right, #10b981, #f59e0b, #ef4444)' }} />
            <div className="flex justify-between text-xs text-slate-500 mt-1">
              <span>0%</span>
              <span>60%</span>
              <span>100%</span>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Node States
            </p>
            <div className="space-y-2 text-xs">
              {[
                { color: 'bg-emerald-500', label: 'Normal (< 54% RH)' },
                { color: 'bg-amber-500',   label: 'Warning (≥ 54% RH)' },
                { color: 'bg-red-500',     label: 'Critical (≥ 60% RH)' },
                { color: 'bg-slate-700',   label: 'Offline / No data' },
              ].map(({ color, label }) => (
                <div key={label} className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-sm ${color} shrink-0`} />
                  <span className="text-slate-400">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Phase 3 Note
            </p>
            <p className="text-xs text-slate-600">
              Replace the auto-layout with an imported SVG of your warehouse
              floor-plan to enable true spatial positioning.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
