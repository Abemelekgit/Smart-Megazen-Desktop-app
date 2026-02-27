/**
 * src/services/firebase.js — The Source of Truth
 *
 * This module owns all Firebase configuration and exposes helpers for
 * real-time data subscriptions. The renderer context (React) never
 * imports the Firebase SDK directly — it goes through this service layer.
 *
 * Database Path Map (from Project Bible):
 *   /public/data/readings/          → Live sensor streams (all nodes)
 *   /public/data/readings/{nodeId}/ → Single node live feed
 *   /users/{uid}/config/            → Per-user threshold settings
 *   /logs/                          → Historical data for reports
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getDatabase,
  ref,
  onValue,
  off,
  set,
  update,
  push,
  serverTimestamp,
  query,
  orderByChild,
  limitToLast,
} from 'firebase/database';
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  multiFactor,
} from 'firebase/auth';

// ─── Firebase Config (from Vite env vars) ────────────────────────────────────
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL:       import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

// ─── Singleton initialisation (safe for HMR / hot reload) ────────────────────
const IS_PREVIEW = !firebaseConfig.apiKey ||
  firebaseConfig.apiKey === 'your_api_key_here';

const app  = IS_PREVIEW
  ? null
  : (getApps().length ? getApp() : initializeApp(firebaseConfig));
const db   = IS_PREVIEW ? null : getDatabase(app);
const auth = IS_PREVIEW ? null : getAuth(app);

// ─── Heartbeat threshold (fallback to 60 s per Project Bible) ────────────────
export const HEARTBEAT_TIMEOUT_MS =
  (Number(import.meta.env.VITE_HEARTBEAT_TIMEOUT_SECONDS) || 60) * 1000;

// ─── Database Path Helpers ────────────────────────────────────────────────────
export const paths = {
  allReadings:    ()         => 'public/data/readings',
  nodeReading:    (nodeId)   => `public/data/readings/${nodeId}`,
  userConfig:     (uid)      => `users/${uid}/config`,
  nodeThreshold:  (uid, nid) => `users/${uid}/config/thresholds/${nid}`,
  logs:           ()         => 'logs',
  nodeLog:        (nodeId)   => `logs/${nodeId}`,
};

// ─── Realtime Subscriptions ───────────────────────────────────────────────────

/**
 * Subscribe to all live sensor readings.
 * @param {(data: Record<string, SensorReading>) => void} callback
 * @returns {() => void} unsubscribe function
 *
 * Expected shape per node:
 * {
 *   nodeId:      "NODE-01",
 *   name:        "Bay A — Stack 1",
 *   temperature: 22.4,
 *   humidity:    58.1,
 *   battery:     87,
 *   timestamp:   1700000000000,   ← set by ESP32 before transmission
 *   rssi:        -67,             ← signal strength (optional)
 * }
 */
export function subscribeToAllReadings(callback) {
  if (!db) { callback({}); return () => {}; }
  const readingsRef = ref(db, paths.allReadings());
  onValue(readingsRef, (snapshot) => {
    const raw = snapshot.val();
    if (!raw) { callback({}); return; }
    callback(raw);
  }, (error) => {
    console.error('[Firebase] subscribeToAllReadings error:', error);
  });
  return () => off(readingsRef);
}

/**
 * Subscribe to a single node's live reading.
 * @param {string} nodeId
 * @param {(data: SensorReading | null) => void} callback
 * @returns {() => void} unsubscribe function
 */
export function subscribeToNode(nodeId, callback) {
  if (!db) { callback(null); return () => {}; }
  const nodeRef = ref(db, paths.nodeReading(nodeId));
  onValue(nodeRef, (snapshot) => {
    callback(snapshot.val());
  }, (error) => {
    console.error(`[Firebase] subscribeToNode(${nodeId}) error:`, error);
  });
  return () => off(nodeRef);
}

/**
 * Subscribe to a user's threshold configuration.
 * @param {string} uid
 * @param {(config: object) => void} callback
 * @returns {() => void} unsubscribe function
 */
export function subscribeToUserConfig(uid, callback) {
  if (!db) { callback({}); return () => {}; }
  const configRef = ref(db, paths.userConfig(uid));
  onValue(configRef, (snapshot) => {
    callback(snapshot.val() || {});
  });
  return () => off(configRef);
}

// ─── Writes ───────────────────────────────────────────────────────────────────

/**
 * Update threshold settings for a specific node.
 * @param {string} uid
 * @param {string} nodeId
 * @param {{ maxHumidity: number, minTemp: number, maxTemp: number }} thresholds
 */
export async function setNodeThresholds(uid, nodeId, thresholds) {
  if (!db) { console.warn('[Firebase] setNodeThresholds called in preview mode'); return; }
  await set(ref(db, paths.nodeThreshold(uid, nodeId)), thresholds);
}

/**
 * Fetch recent log entries for a node (for report generation).
 * @param {string} nodeId
 * @param {number} limit
 * @returns {Promise<object[]>}
 */
export async function fetchNodeLogs(nodeId, limit = 200) {
  if (!db) return [];
  return new Promise((resolve, reject) => {
    const logsRef = query(
      ref(db, paths.nodeLog(nodeId)),
      orderByChild('timestamp'),
      limitToLast(limit)
    );
    onValue(logsRef, (snapshot) => {
      const data = snapshot.val();
      off(logsRef);
      resolve(data ? Object.values(data) : []);
    }, reject, { onlyOnce: true });
  });
}

// ─── Authentication ───────────────────────────────────────────────────────────

export const firebaseAuth = auth;

/**
 * Sign in with email + password.
 * @param {string} email
 * @param {string} password
 * @returns {Promise<import('firebase/auth').UserCredential>}
 */
export function login(email, password) {
  if (!auth) return Promise.reject(new Error('Firebase not configured'));
  return signInWithEmailAndPassword(auth, email, password);
}

/** Sign out the current user. */
export function logout() {
  if (!auth) return Promise.resolve();
  return signOut(auth);
}

/**
 * Subscribe to auth state changes.
 * @param {(user: import('firebase/auth').User | null) => void} callback
 * @returns {() => void} unsubscribe function
 */
export function onAuthChange(callback) {
  if (!auth) { callback(null); return () => {}; }
  return onAuthStateChanged(auth, callback);
}

export { db, app };
