// Node status enum — kept in its own file so Vite HMR never conflicts
// with React component exports.
export const NodeStatus = {
  ONLINE:   'ONLINE',
  WARNING:  'WARNING',
  CRITICAL: 'CRITICAL',
  OFFLINE:  'OFFLINE',
};
