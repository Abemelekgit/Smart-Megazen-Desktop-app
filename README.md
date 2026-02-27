# Smart-Megazen Control Center

Real-time IoT warehouse environmental monitoring desktop app built with **Electron 31 + React 18 + Vite 5 + Tailwind CSS 3 + Firebase**.

![Smart-Megazen](https://img.shields.io/badge/version-1.0.0-blue) ![Electron](https://img.shields.io/badge/Electron-31-47848F) ![React](https://img.shields.io/badge/React-18-61DAFB)

---

## Features

- **Live Sensor Dashboard** — 10-node real-time grid with temperature, humidity, battery, and RSSI
- **Critical Alert Overlay** — automatic full-screen alert when a node breaches thresholds or goes offline
- **Humidity Heatmap** — visual warehouse floor map colored by humidity readings
- **PDF Reports** — exportable sensor snapshots via native save dialog
- **Per-node Settings** — configurable thresholds (max humidity, temp range, battery floor)
- **Firebase Realtime Database** — live push updates from ESP32 sensor nodes
- **Offline-safe** — mock data preview mode when Firebase is not configured

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Firebase (optional for preview)

```bash
cp .env.example .env.local
# Fill in your Firebase credentials in .env.local
```

### 3. Run the app

```bash
npm start
```

> **Linux (Wayland):** The `npm start` script includes the correct `--ozone-platform=wayland` flags automatically.

---

## Project Structure

```
Smart-Megazen/
├── electron/
│   ├── main.js          # Electron main process, IPC handlers, security
│   └── preload.js       # Secure IPC bridge → window.megazen API
├── src/
│   ├── components/
│   │   ├── Sidebar.jsx        # Navigation + live status pills
│   │   ├── Dashboard.jsx      # KPI cards + sensor grid
│   │   ├── SensorGrid.jsx     # Sortable live sensor table
│   │   ├── Map.jsx            # Humidity heatmap grid
│   │   ├── CriticalAlert.jsx  # Full-screen critical overlay
│   │   ├── Reports.jsx        # PDF export interface
│   │   └── Settings.jsx       # Per-node threshold config
│   ├── context/
│   │   └── SensorContext.jsx  # Global real-time state + watchdog
│   ├── services/
│   │   └── firebase.js        # Firebase SDK wrapper (null-safe)
│   ├── constants/
│   │   └── nodeStatus.js      # NodeStatus enum
│   ├── App.jsx                # Root component + auth gate
│   ├── main.jsx               # React entry point + error boundary
│   └── index.css              # Tailwind + custom Command Center theme
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## Firebase Database Schema

```
/public/data/readings/{nodeId}/
  nodeId:      "NODE-01"
  name:        "Bay A — Stack 1"
  temperature: 22.4        (°C)
  humidity:    58.1        (% RH)
  battery:     87          (%)
  rssi:        -67         (dBm)
  timestamp:   1700000000000

/users/{uid}/config/thresholds/{nodeId}/
  maxHumidity: 60
  minTemp:     10
  maxTemp:     35
```

---

## Default Thresholds (configurable per node)

| Parameter    | Default | Alert Level |
|-------------|---------|-------------|
| Max Humidity | 60% RH  | CRITICAL    |
| Min Temp     | 10°C    | CRITICAL    |
| Max Temp     | 35°C    | CRITICAL    |
| Min Battery  | 15%     | WARNING     |
| Heartbeat    | 60 sec  | OFFLINE     |

---

## Security

- `contextIsolation: true` — renderer has no direct Node.js access
- `nodeIntegration: false` — all Node APIs go through the IPC bridge
- Whitelisted IPC channels only (`app:get-version`, `dialog:save-report`, `shell:open-external`, `alert:critical`)
- Firebase credentials stored in `.env.local` (gitignored)
