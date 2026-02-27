/**
 * src/context/SensorContext.jsx — Global Real-Time State
 *
 * Provides a single authoritative source for live sensor data throughout
 * the entire application. All components subscribe here rather than opening
 * their own Firebase listeners.
 *
 * Commandment enforced: "Safety First" — a watchdog timer checks every second
 * whether any connected node has gone silent for > HEARTBEAT_TIMEOUT_MS.
 * Silent nodes are flagged as OFFLINE and a "Critical Alert" is triggered.
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';
import {
  subscribeToAllReadings,
  subscribeToUserConfig,
  HEARTBEAT_TIMEOUT_MS,
} from '../services/firebase';
import { NodeStatus } from '../constants/nodeStatus';
export { NodeStatus } from '../constants/nodeStatus'; // re-export for compat

// ─── DEV PREVIEW: mock sensor data (used when Firebase is not configured) ─────
const IS_PREVIEW = !import.meta.env.VITE_FIREBASE_API_KEY ||
  import.meta.env.VITE_FIREBASE_API_KEY === 'your_api_key_here';

function makeMockReadings() {
  const now = Date.now();
  const nodes = [
    { id: 'NODE-01', name: 'Bay A — Stack 1',   temp: 22.4, hum: 57.2, bat: 92, rssi: -61 },
    { id: 'NODE-02', name: 'Bay A — Stack 2',   temp: 23.1, hum: 61.8, bat: 78, rssi: -68 },  // CRITICAL
    { id: 'NODE-03', name: 'Bay B — Stack 1',   temp: 21.9, hum: 54.5, bat: 100,rssi: -55 },
    { id: 'NODE-04', name: 'Bay B — Stack 2',   temp: 24.0, hum: 48.3, bat: 65, rssi: -72 },
    { id: 'NODE-05', name: 'Bay C — Entrance',  temp: 26.3, hum: 38.0, bat: 88, rssi: -59 },
    { id: 'NODE-06', name: 'Bay C — Deep',      temp: 22.8, hum: 56.9, bat: 41, rssi: -80 },  // low bat
    { id: 'NODE-07', name: 'Cold Store — Left', temp: 12.1, hum: 42.2, bat: 97, rssi: -63 },
    { id: 'NODE-08', name: 'Cold Store — Right',temp: 11.8, hum: 44.0, bat: 95, rssi: -65 },
    { id: 'NODE-09', name: 'Loading Bay',       temp: 28.5, hum: 35.1, bat: 73, rssi: -70 },
    { id: 'NODE-10', name: 'Roof Vent',         temp: 31.2, hum: 29.8, bat: 60, rssi: -85 },
  ];
  const result = {};
  nodes.forEach(({ id, name, temp, hum, bat, rssi }) => {
    result[id] = {
      nodeId:      id,
      name,
      temperature: +(temp + (Math.random() * 0.6 - 0.3)).toFixed(1),
      humidity:    +(hum  + (Math.random() * 1.0 - 0.5)).toFixed(1),
      battery:     bat,
      rssi,
      timestamp:   id === 'NODE-10' ? now - 90000 : now - Math.floor(Math.random() * 8000),
    };
  });
  return result;
}

// ─── Context ──────────────────────────────────────────────────────────────────
const SensorContext = createContext(null);

// ─── Default Thresholds (overridden by user config from Firebase) ─────────────
const DEFAULT_THRESHOLDS = {
  maxHumidity: 60,   // % RH — Project Bible target for Coffee
  minTemp:     10,   // °C
  maxTemp:     35,   // °C
  minBattery:  15,   // %  — warn when battery is low
};

// ─── Helper: derive a node's status from its reading and thresholds ───────────
function deriveNodeStatus(reading, thresholds) {
  if (!reading) return NodeStatus.OFFLINE;

  const t = { ...DEFAULT_THRESHOLDS, ...thresholds };
  const { humidity, temperature, battery } = reading;

  if (
    humidity    >  t.maxHumidity ||
    temperature <  t.minTemp     ||
    temperature >  t.maxTemp
  ) return NodeStatus.CRITICAL;

  if (
    humidity    >= t.maxHumidity * 0.9  ||  // within 10% of max
    battery     <= t.minBattery
  ) return NodeStatus.WARNING;

  return NodeStatus.ONLINE;
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export function SensorProvider({ children, currentUser }) {
  const [readings,      setReadings]      = useState({});   // raw Firebase data
  const [processedNodes, setProcessedNodes] = useState([]); // enriched node list
  const [criticalNodes, setCriticalNodes] = useState([]);   // nodes in CRITICAL/OFFLINE
  const [userConfig,    setUserConfig]    = useState({});   // threshold settings
  const [isCriticalAlert, setIsCriticalAlert] = useState(false);
  const [stats, setStats] = useState({
    totalNodes: 0,
    onlineCount: 0,
    criticalCount: 0,
    offlineCount: 0,
    avgHumidity: null,
    avgTemperature: null,
  });

  // ── Watchdog timer ref ──────────────────────────────────────────────────────
  const watchdogRef    = useRef(null);
  const readingsRef    = useRef({});   // sync copy for the watchdog interval
  const userConfigRef  = useRef({});

  // ── Keep sync refs in step with state ──────────────────────────────────────
  useEffect(() => { readingsRef.current   = readings;   }, [readings]);
  useEffect(() => { userConfigRef.current = userConfig; }, [userConfig]);

  // ── Process raw readings into enriched node list ────────────────────────────
  const processReadings = useCallback((raw, config) => {
    const now     = Date.now();
    const nodes   = [];
    const crits   = [];
    let   onlineN = 0, critN = 0, offN = 0;
    let   sumH    = 0, sumT = 0, countH = 0, countT = 0;

    Object.entries(raw).forEach(([nodeId, reading]) => {
      const thresholds  = config?.thresholds?.[nodeId] || {};
      const lastSeen    = reading?.timestamp || 0;
      const isTimedOut  = (now - lastSeen) > HEARTBEAT_TIMEOUT_MS;
      const baseStatus  = isTimedOut ? NodeStatus.OFFLINE : deriveNodeStatus(reading, thresholds);

      const node = {
        id:          nodeId,
        name:        reading?.name        || nodeId,
        temperature: reading?.temperature ?? null,
        humidity:    reading?.humidity    ?? null,
        battery:     reading?.battery     ?? null,
        rssi:        reading?.rssi        ?? null,
        timestamp:   reading?.timestamp   ?? null,
        status:      baseStatus,
        isTimedOut,
        lastSeenMs:  lastSeen ? now - lastSeen : null,
        thresholds:  { ...DEFAULT_THRESHOLDS, ...thresholds },
      };

      nodes.push(node);

      if (baseStatus === NodeStatus.CRITICAL || baseStatus === NodeStatus.OFFLINE) {
        crits.push(node);
      }

      // Stats accumulation
      if (baseStatus !== NodeStatus.OFFLINE) {
        onlineN++;
        if (reading?.humidity    != null) { sumH += reading.humidity;    countH++; }
        if (reading?.temperature != null) { sumT += reading.temperature; countT++; }
      } else {
        offN++;
      }
      if (baseStatus === NodeStatus.CRITICAL) critN++;
    });

    nodes.sort((a, b) => a.id.localeCompare(b.id));

    setProcessedNodes(nodes);
    setCriticalNodes(crits);
    setStats({
      totalNodes:     nodes.length,
      onlineCount:    onlineN,
      criticalCount:  critN,
      offlineCount:   offN,
      avgHumidity:    countH > 0 ? +(sumH / countH).toFixed(1) : null,
      avgTemperature: countT > 0 ? +(sumT / countT).toFixed(1) : null,
    });

    // ── Trigger Critical Alert (Commandment: Safety First) ─────────────────
    // In preview mode, don't auto-fire the overlay so the UI is visible
    if (!IS_PREVIEW) {
      if (crits.length > 0) {
        setIsCriticalAlert(true);
        window.megazen?.triggerAlert();
      } else {
        setIsCriticalAlert(false);
      }
    }
  }, []);

  // ── Firebase subscription ───────────────────────────────────────────────────
  useEffect(() => {
    if (IS_PREVIEW) {
      // DEV PREVIEW: seed with mock data and update every 4 s to simulate live feed
      const tick = () => {
        const raw = makeMockReadings();
        setReadings(raw);
        processReadings(raw, userConfigRef.current);
      };
      tick();
      const interval = setInterval(tick, 4000);
      return () => clearInterval(interval);
    }

    const unsubReadings = subscribeToAllReadings((raw) => {
      setReadings(raw);
      processReadings(raw, userConfigRef.current);
    });

    return () => { unsubReadings(); };
  }, [processReadings]);

  // ── User Config subscription ────────────────────────────────────────────────
  useEffect(() => {
    if (!currentUser?.uid) return;
    const unsubConfig = subscribeToUserConfig(currentUser.uid, (config) => {
      setUserConfig(config);
      processReadings(readingsRef.current, config);
    });
    return () => { unsubConfig(); };
  }, [currentUser?.uid, processReadings]);

  // ── Watchdog: re-evaluate OFFLINE status every 5 seconds ───────────────────
  // (Firebase won't push an update when a node goes silent, so we poll locally)
  useEffect(() => {
    watchdogRef.current = setInterval(() => {
      processReadings(readingsRef.current, userConfigRef.current);
    }, 5000);

    return () => { clearInterval(watchdogRef.current); };
  }, [processReadings]);

  // ─── Context Value ──────────────────────────────────────────────────────────
  const value = {
    readings,
    processedNodes,
    criticalNodes,
    userConfig,
    stats,
    isCriticalAlert,
    dismissCriticalAlert: () => setIsCriticalAlert(false),
    HEARTBEAT_TIMEOUT_MS,
  };

  return (
    <SensorContext.Provider value={value}>
      {children}
    </SensorContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useSensors() {
  const ctx = useContext(SensorContext);
  if (!ctx) throw new Error('useSensors must be used within a <SensorProvider>');
  return ctx;
}

export default SensorContext;
