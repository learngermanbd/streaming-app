# StreamApp — Live Sports Streaming Platform

Complete streaming app built from the Sportzfy v22 reverse engineering analysis and Final Build Plan.

## Project Structure

```
streaming-app/
├── android/          # Kotlin + Jetpack Compose + Media3 ExoPlayer
├── backend/          # Node.js + Express + SQLite API
├── admin/            # Admin dashboard (HTML)
└── scripts/          # Utility scripts
```

## Quick Start

### 1. Backend

```powershell
cd streaming-app\backend
npm install
npm run seed
npm start
```

Server runs at `http://localhost:3000`
- API: `http://localhost:3000/api/v1/categories`
- Admin: `http://localhost:3000/admin`

### 2. Telegram Bot (optional)

```powershell
$env:TELEGRAM_BOT_TOKEN="your_token_from_botfather"
npm run bot
```

### 3. Android App

Open `streaming-app/android` in Android Studio and run on emulator.

- Emulator API URL: `http://10.0.2.2:3000/api/v1/` (configured in build.gradle.kts)
- Physical device: change `API_BASE_URL` to your PC's LAN IP

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/config` | App configuration |
| GET | `/api/v1/categories` | Sport categories |
| GET | `/api/v1/channels/:id` | Channels in category |
| GET | `/api/v1/stream/:id` | Stream links for channel |
| GET | `/api/v1/live` | Live events & channels |
| GET | `/api/v1/search?q=` | Search channels |
| POST | `/api/v1/analytics` | Track events |
| POST | `/api/v1/crash-report` | Crash reports |

## Features

- **Android**: Splash, Home, Categories, Channels, HLS Player (ExoPlayer), Live, Search, PiP support
- **Backend**: SQLite database, seed data with public HLS test streams, health checker (60s)
- **Telegram Bot**: `/submit`, `/channels`, `/status`, `/mystats` with HLS validation
- **Admin Dashboard**: Real-time stats, channel health, analytics

## Test Streams (Seed Data)

- Mux 720p test stream
- Tears of Steel 1080p
- Apple BipBop 720p
- Akamai live test stream

## Deployment

See `Final_Build_Plan.html` for full deployment roadmap (Render, Supabase, VPS).
