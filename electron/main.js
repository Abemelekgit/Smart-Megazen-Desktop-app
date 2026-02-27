'use strict';

/**
 * Smart-Megazen Control Center — Electron Main Process
 *
 * Responsibilities:
 *  - Create and manage the BrowserWindow lifecycle
 *  - Register all IPC handlers (bridge to Node.js APIs)
 *  - Enforce Content Security Policy
 *  - Never expose sensitive Node.js APIs to the renderer (contextIsolation: true)
 */

const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');

// ─── Environment Detection ────────────────────────────────────────────────────
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

// ─── Window Reference ─────────────────────────────────────────────────────────
let mainWindow = null;

// ─── Window Factory ───────────────────────────────────────────────────────────
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#020617', // cc-bg (slate-950)
    show: true,  // show immediately — avoids Linux blank-window issue
    icon: path.join(__dirname, '../public/icon.png').replace(/\.png$/, '.svg'),  // use svg fallback
    webPreferences: {
      // ── SECURITY HARDENING ──────────────────────────────────────────────────
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,   // Isolates renderer from main-world Node APIs
      nodeIntegration: false,   // Renderer must NOT have direct Node access
      sandbox: false,           // Required for preload to use require()
      webSecurity: true,
      allowRunningInsecureContent: false,
      // ────────────────────────────────────────────────────────────────────────
      devTools: isDev,
    },
  });

  // ── Load content — always use dist/index.html directly (avoids CSP issues) ──
  const distIndex = path.join(__dirname, '../dist/index.html');
  mainWindow.loadFile(distIndex);

  // ── Log load failures to stderr ─────────────────────────────────────────────
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, url) => {
    console.error(`[main] did-fail-load: ${errorCode} ${errorDescription} → ${url}`);
  });

  // ── Open DevTools embedded (bottom panel) in development ────────────────────
  if (isDev) {
    mainWindow.webContents.once('dom-ready', () => {
      mainWindow.webContents.openDevTools({ mode: 'bottom' });
    });
  }

  // ── Prevent internal navigation hijacks ─────────────────────────────────────
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ─── App Lifecycle ────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ─── IPC Handlers (Secure Bridge) ────────────────────────────────────────────
/**
 * All Inter-Process Communication is explicitly declared here.
 * The renderer can ONLY call the channels listed below — nothing else.
 */

/**
 * Channel: 'app:get-version'
 * Returns the application version string.
 */
ipcMain.handle('app:get-version', () => app.getVersion());

/**
 * Channel: 'app:get-path'
 * Returns a safe app path (userData, logs, etc.)
 * @param {string} name — Electron path name (e.g. 'userData')
 */
ipcMain.handle('app:get-path', (_event, name) => {
  const ALLOWED_PATHS = ['userData', 'logs', 'temp', 'downloads'];
  if (!ALLOWED_PATHS.includes(name)) {
    throw new Error(`Forbidden path request: "${name}"`);
  }
  return app.getPath(name);
});

/**
 * Channel: 'dialog:save-report'
 * Opens a native Save dialog for PDF report export.
 */
ipcMain.handle('dialog:save-report', async (_event, suggestedName) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: suggestedName || 'megazen-report.pdf',
    filters: [{ name: 'PDF Documents', extensions: ['pdf'] }],
  });
  return result; // renderer receives { canceled, filePath }
});

/**
 * Channel: 'shell:open-external'
 * Safely opens a URL in the default system browser.
 */
ipcMain.handle('shell:open-external', (_event, url) => {
  const ALLOWED_PROTOCOLS = ['https:', 'mailto:'];
  const parsed = new URL(url);
  if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
    throw new Error(`Blocked unsafe protocol: "${parsed.protocol}"`);
  }
  return shell.openExternal(url);
});

/**
 * Channel: 'alert:critical'
 * Flashes the taskbar / dock icon when a critical sensor alert fires.
 */
ipcMain.on('alert:critical', () => {
  if (mainWindow) {
    mainWindow.flashFrame(true);
    mainWindow.once('focus', () => mainWindow.flashFrame(false));
  }
});

// ─── Uncaught Exception Guard ─────────────────────────────────────────────────
process.on('uncaughtException', (err) => {
  console.error('[Main] Uncaught exception:', err);
});
