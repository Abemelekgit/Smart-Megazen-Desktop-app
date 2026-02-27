#!/usr/bin/env node
/**
 * electron-wait-vite.js
 * Waits for the Vite dev server to be ready before launching Electron.
 * Used by the `dev` npm script via concurrently.
 */

const { execSync, spawn } = require('child_process');
const waitOn = require('wait-on');

const VITE_URL = 'http://localhost:5173';

waitOn({ resources: [VITE_URL], timeout: 30000 })
  .then(() => {
    const electron = spawn(
      require.resolve('.bin/electron'),
      ['.'],
      {
        stdio: 'inherit',
        env: { ...process.env, NODE_ENV: 'development' },
        shell: process.platform === 'win32',
      }
    );
    electron.on('close', (code) => process.exit(code));
  })
  .catch((err) => {
    console.error('Vite dev server never started:', err.message);
    process.exit(1);
  });
