/**
 * src/components/SensorGrid.jsx
 *
 * Live sensor table — displays all nodes with their most recent reading.
 * Columns: Status · Node ID · Name · Temperature · Humidity · Battery · Last Seen
 */

import React, { useState } from 'react';
import { useSensors } from '../context/SensorContext';
import { NodeStatus } from '../constants/nodeStatus';

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    [NodeStatus.ONLINE]:   { cls: 'bg-emerald-900/60 text-emerald-400', dot: 'bg-emerald-500' },
    [NodeStatus.WARNING]:  { cls: 'bg-amber-900/60  text-amber-400',    dot: 'bg-amber-500'   },
    [NodeStatus.CRITICAL]: { cls: 'bg-red-900/60    text-red-400',      dot: 'bg-red-500'     },
    [NodeStatus.OFFLINE]:  { cls: 'bg-slate-800     text-slate-500',    dot: 'bg-slate-600'   },
  };
  const s = map[status] || map[NodeStatus.OFFLINE];
  return (
    <span className={`cc-badge ${s.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot} ${
        status !== NodeStatus.OFFLINE ? 'animate-pulse' : ''
      }`} />
      {status}
    </span>
  );
}

// ─── Battery Indicator ────────────────────────────────────────────────────────
function Battery({ pct }) {
  if (pct == null) return <span className="text-slate-700">—</span>;
  const color =
    pct <= 15 ? 'text-red-400' :
    pct <= 35 ? 'text-amber-400' :
                'text-emerald-400';
  const bars = Math.round(pct / 25); // 0–4 bars
  return (
    <span className={`font-mono ${color}`}>
      {'█'.repeat(bars)}{'░'.repeat(4 - bars)} {pct}%
    </span>
  );
}

// ─── "Last Seen" relative time ─────────────────────────────────────────────────
function LastSeen({ ms }) {
  if (ms == null) return <span className="text-slate-700">—</span>;
  if (ms < 5000)   return <span className="text-emerald-400">just now</span>;
  if (ms < 60000)  return <span className="text-slate-400">{Math.round(ms / 1000)}s ago</span>;
  if (ms < 3600000)return <span className="text-amber-400">{Math.round(ms / 60000)}m ago</span>;
  return <span className="text-red-400">{Math.round(ms / 3600000)}h ago</span>;
}

// ─── Metric Cell ──────────────────────────────────────────────────────────────
function MetricCell({ value, unit, warn, crit }) {
  if (value == null) return <span className="text-slate-700">—</span>;
  const color = crit ? 'text-red-400' : warn ? 'text-amber-400' : 'text-slate-200';
  return (
    <span className={`font-mono font-medium ${color}`}>
      {value}
      <span className="text-slate-500 text-xs ml-0.5">{unit}</span>
    </span>
  );
}

// ─── Table Header Sort Button ─────────────────────────────────────────────────
function SortTh({ label, field, sortField, sortDir, onSort }) {
  const active = sortField === field;
  return (
    <th
      onClick={() => onSort(field)}
      className="px-3 py-3 text-left text-xs font-semibold text-slate-400
                 uppercase tracking-wider cursor-pointer hover:text-slate-200
                 select-none whitespace-nowrap"
    >
      {label}
      {active && (
        <span className="ml-1 text-blue-400">{sortDir === 'asc' ? '↑' : '↓'}</span>
      )}
    </th>
  );
}

// ─── SensorGrid ───────────────────────────────────────────────────────────────
export default function SensorGrid() {
  const { processedNodes } = useSensors();
  const [search,    setSearch]    = useState('');
  const [sortField, setSortField] = useState('id');
  const [sortDir,   setSortDir]   = useState('asc');

  const handleSort = (field) => {
    if (field === sortField) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const filtered = processedNodes
    .filter((n) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        n.id.toLowerCase().includes(q) ||
        n.name.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      let va = a[sortField], vb = b[sortField];
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();
      const cmp = va < vb ? -1 : va > vb ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const cols = [
    { label: 'Status',      field: 'status'      },
    { label: 'Node ID',     field: 'id'          },
    { label: 'Name',        field: 'name'        },
    { label: 'Temp (°C)',   field: 'temperature' },
    { label: 'Humidity (%)',field: 'humidity'    },
    { label: 'Battery',     field: 'battery'     },
    { label: 'Signal',      field: 'rssi'        },
    { label: 'Last Seen',   field: 'lastSeenMs'  },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-3 shrink-0">
        <h2 className="text-sm font-semibold text-slate-300">
          Live Sensor Grid
          <span className="ml-2 text-xs text-slate-600 font-normal">
            ({filtered.length} / {processedNodes.length} nodes)
          </span>
        </h2>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter nodes…"
          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5
                     text-sm text-slate-200 placeholder-slate-600 focus:outline-none
                     focus:border-blue-500 w-56"
        />
      </div>

      {/* ── Table ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto rounded-xl border border-slate-800">
        <table className="w-full text-sm border-collapse">
          <thead className="bg-slate-900 sticky top-0 z-10 border-b border-slate-800">
            <tr>
              {cols.map((c) => (
                <SortTh
                  key={c.field}
                  label={c.label}
                  field={c.field}
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={cols.length} className="text-center py-16 text-slate-600">
                  {processedNodes.length === 0
                    ? 'Waiting for sensor data from Firebase…'
                    : 'No nodes match your filter.'}
                </td>
              </tr>
            ) : (
              filtered.map((node) => (
                <NodeRow key={node.id} node={node} />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Node Row ─────────────────────────────────────────────────────────────────
function NodeRow({ node }) {
  const t = node.thresholds;
  const rowHighlight =
    node.status === NodeStatus.CRITICAL ? 'bg-red-900/5  hover:bg-red-900/10' :
    node.status === NodeStatus.OFFLINE  ? 'bg-slate-900/40 opacity-60 hover:opacity-80' :
    node.status === NodeStatus.WARNING  ? 'bg-amber-900/5 hover:bg-amber-900/10' :
                                          'hover:bg-slate-800/40';

  return (
    <tr className={`transition-colors duration-100 ${rowHighlight}`}>
      {/* Status */}
      <td className="px-3 py-3 whitespace-nowrap">
        <StatusBadge status={node.status} />
      </td>
      {/* Node ID */}
      <td className="px-3 py-3 font-mono text-xs text-blue-400 whitespace-nowrap">
        {node.id}
      </td>
      {/* Name */}
      <td className="px-3 py-3 text-slate-300 max-w-[180px] truncate">
        {node.name}
      </td>
      {/* Temperature */}
      <td className="px-3 py-3 whitespace-nowrap">
        <MetricCell
          value={node.temperature}
          unit="°C"
          warn={node.temperature >= t.maxTemp * 0.9 || node.temperature <= t.minTemp * 1.1}
          crit={node.temperature > t.maxTemp || node.temperature < t.minTemp}
        />
      </td>
      {/* Humidity */}
      <td className="px-3 py-3 whitespace-nowrap">
        <MetricCell
          value={node.humidity}
          unit="%"
          warn={node.humidity >= t.maxHumidity * 0.9}
          crit={node.humidity >  t.maxHumidity}
        />
      </td>
      {/* Battery */}
      <td className="px-3 py-3 whitespace-nowrap">
        <Battery pct={node.battery} />
      </td>
      {/* RSSI */}
      <td className="px-3 py-3 whitespace-nowrap font-mono text-xs text-slate-500">
        {node.rssi != null ? `${node.rssi} dBm` : '—'}
      </td>
      {/* Last Seen */}
      <td className="px-3 py-3 whitespace-nowrap text-xs">
        <LastSeen ms={node.lastSeenMs} />
      </td>
    </tr>
  );
}
