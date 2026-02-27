'use strict';

/**
 * Smart-Megazen Preload Script — IPC Security Bridge
 *
 * This file runs in the renderer's process BEFORE any web content loads,
 * but with access to Node.js APIs. It creates a safe, explicit "window.megazen"
 * API that the renderer can call — acting as the ONLY gateway between the
 * sandboxed UI and the privileged Electron main process.
 *
 * Commandment: The renderer must NEVER have direct access to Node.js APIs.
 */

const { contextBridge, ipcRenderer } = require('electron');

// ─── Allowed IPC channels ─────────────────────────────────────────────────────
const VALID_SEND_CHANNELS    = ['alert:critical'];
const VALID_INVOKE_CHANNELS  = [
  'app:get-version',
  'app:get-path',
  'dialog:save-report',
  'shell:open-external',
];

// ─── Expose to renderer via window.megazen ────────────────────────────────────
contextBridge.exposeInMainWorld('megazen', {
  /**
   * Invoke a two-way IPC channel (request/response).
   * @param {string} channel
   * @param {...any} args
   * @returns {Promise<any>}
   */
  invoke: (channel, ...args) => {
    if (!VALID_INVOKE_CHANNELS.includes(channel)) {
      return Promise.reject(new Error(`IPC invoke blocked on channel: "${channel}"`));
    }
    return ipcRenderer.invoke(channel, ...args);
  },

  /**
   * Fire-and-forget one-way message to the main process.
   * @param {string} channel
   * @param {...any} args
   */
  send: (channel, ...args) => {
    if (!VALID_SEND_CHANNELS.includes(channel)) {
      console.warn(`IPC send blocked on channel: "${channel}"`);
      return;
    }
    ipcRenderer.send(channel, ...args);
  },

  /**
   * Convenience helpers
   */
  getVersion:    ()           => ipcRenderer.invoke('app:get-version'),
  getPath:       (name)       => ipcRenderer.invoke('app:get-path', name),
  saveReport:    (filename)   => ipcRenderer.invoke('dialog:save-report', filename),
  openExternal:  (url)        => ipcRenderer.invoke('shell:open-external', url),
  triggerAlert:  ()           => ipcRenderer.send('alert:critical'),
});

// ─── Expose a read-only platform indicator ────────────────────────────────────
contextBridge.exposeInMainWorld('platform', {
  os: process.platform, // 'linux' | 'win32' | 'darwin'
});
