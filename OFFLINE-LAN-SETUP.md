# 📡 Offline LAN Setup Guide (Windows + npm)

> Complete guide for running the Quiz Bee Competition System on a local network with **zero internet dependency** using **npm on Windows**.

---

## 📋 Table of Contents

1. [Overview](#-overview)
2. [What You Need](#-what-you-need)
3. [Step 1: Install Node.js (One-Time)](#-step-1-install-nodejs-one-time)
4. [Step 2: Build the App (One-Time)](#-step-2-build-the-app-one-time)
5. [Step 3: Set Up the Local Network](#-step-3-set-up-the-local-network)
6. [Step 4: Start the Server](#-step-4-start-the-server)
7. [Step 5: Connect Devices](#-step-5-connect-devices)
8. [Step 6: Run the Competition](#-step-6-run-the-competition)
9. [Troubleshooting](#-troubleshooting)
10. [Firewall Configuration](#-firewall-configuration)
11. [Crash Recovery](#-crash-recovery)

---

## 🎯 Overview

The Quiz Bee Competition System runs **entirely on a local Windows machine** (laptop or mini-PC) acting as a server. Other devices (phones, tablets, laptops) connect to it over a local Wi-Fi network — **no internet required**.

```
                    ┌─────────────────────┐
                    │   Host Machine      │
                    │   (Windows laptop)  │
                    │                     │
                    │  Quiz Bee Server    │
                    │  (Next.js + SQLite) │
                    │  Port 3000          │
                    └──────────┬──────────┘
                               │
                    ┌──────────┴──────────┐
                    │   Wi-Fi Router      │
                    │   (no internet)     │
                    └──────────┬──────────┘
                               │
           ┌───────────────────┼───────────────────┐
           │                   │                   │
    ┌──────┴──────┐    ┌──────┴──────┐    ┌──────┴──────┐
    │  Host Laptop │    │  Moderator  │    │  Projector  │
    │  (Game Host) │    │  (Tablet)   │    │  (Display)  │
    └─────────────┘    └─────────────┘    └─────────────┘
```

### Architecture (All Local)

| Component | Technology | Internet Required? |
|-----------|-----------|:------------------:|
| **Server** | Next.js standalone server (Node.js) | No |
| **Database** | SQLite (local file) | No |
| **Real-time sync** | React Query polling (1.5s) | No |
| **Fonts** | @fontsource/inter (bundled) | No |
| **Icons** | Lucide React (bundled) | No |
| **Images** | Local files in /public | No |
| **CSS/JS** | Bundled by Next.js | No |

---

## ✅ What You Need

### Hardware
- **1 Host Machine**: Laptop or mini-PC running **Windows 10/11**
- **1 Wi-Fi Router**: Any standard router (no internet connection needed)
- **1+ Control Devices**: Laptops, tablets, or phones for Host/Moderator/Master
- **1 Display Device**: Laptop or PC connected to a projector/TV

### Software (on host machine only)
- **Node.js 18+** (includes npm) — [Download from nodejs.org](https://nodejs.org)
- The Quiz Bee project files (this repository)

### Recommended Setup
| Role | Device | Browser |
|------|--------|---------|
| Game Host | Laptop on stage | Chrome/Firefox |
| Game Moderator | Tablet or phone (PWA-installable) | Chrome/Safari |
| Game Master | Laptop backstage | Chrome/Firefox |
| Audience Display | Laptop → Projector | Chrome (fullscreen) |

---

## 📦 Step 1: Install Node.js (One-Time)

### Windows (Primary)

1. Go to **https://nodejs.org**
2. Download the **LTS version** (18+ — e.g., v20.x or v22.x)
3. Run the installer (**`node-vXX.X.X-x64.msi`**)
4. Accept all default settings — **make sure "Add to PATH" is checked**
5. Click **Install** → **Finish**

6. **Verify the installation** — open **Command Prompt** (press `Win+R`, type `cmd`, press Enter):

```cmd
node --version
```
Should output something like `v20.11.0` or higher.

```cmd
npm --version
```
Should output something like `10.2.4` or higher.

> ✅ If both commands show version numbers, Node.js and npm are installed correctly.

### Optional: Install Bun (faster alternative)

If you want faster installs and builds, you can also install Bun:

```powershell
# In PowerShell (Run as Administrator)
powershell -c "irm bun.sh/install.ps1 | iex"
```

> **Note:** This guide uses **npm** as the default. All commands work with either npm or bun — just replace `npm` with `bun` if you installed it.

---

## 🔨 Step 2: Build the App (One-Time)

> **Note:** This step requires internet (to download npm packages). After building, the app runs fully offline.

### 2a. Open Command Prompt in the project folder

1. Open **File Explorer** and navigate to the Quiz Bee project folder
2. Click in the **address bar** at the top
3. Type `cmd` and press Enter — this opens Command Prompt in that folder

> Alternatively: Open Command Prompt → `cd C:\path\to\quiz-bee-system`

### 2b. Install dependencies

```cmd
npm install
```

This downloads all required packages. It may take 2-5 minutes depending on your internet speed.

> **If you see warnings** like `npm WARN` — that's normal. Only `npm ERR!` indicates a problem.

### 2c. Set up the database

```cmd
npx prisma generate
npx prisma db push
```

This creates the SQLite database file and generates the Prisma client.

### 2d. Seed demo data (optional)

Start the dev server temporarily to seed the database:

```cmd
npm run dev
```

Wait until you see `✓ Ready in XXXms`, then open a new Command Prompt window and run:

```cmd
curl -X POST http://localhost:3000/api/seed
```

Or open `http://localhost:3000` in your browser → click **Game Master** → **Import/Export** → **Reseed Demo Data**.

Then stop the dev server with `Ctrl+C`.

### 2e. Build for production

```cmd
npm run build
```

This creates a `.next\standalone\` folder containing the self-contained server. This may take 2-5 minutes.

> **After this step, you no longer need internet.** The app runs fully offline from the built files.

---

## 📡 Step 3: Set Up the Local Network

### Option A: Portable Router (Recommended for Venues)

1. **Buy/bring a portable Wi-Fi router** (e.g., TP-Link TL-WR802N, GL.iNet, or any standard router)
2. **Power it on** — no internet/WAN cable needed
3. **Note the Wi-Fi name (SSID) and password**
4. Connect all devices (host machine, moderator tablet, projector laptop) to this Wi-Fi

### Option B: Mobile Hotspot

1. On a phone, enable **Personal Hotspot** (no mobile data needed — just the Wi-Fi)
2. Connect all devices to the hotspot's Wi-Fi
3. Note: the phone itself doesn't need internet

### Option C: Existing Venue Wi-Fi (if available but unreliable)

1. Connect all devices to the venue's Wi-Fi
2. The app will work as long as devices can reach each other on the LAN
3. Internet is NOT required — only LAN connectivity matters

### Finding the Host Machine's IP Address

**Windows:**
```cmd
ipconfig
```
Look for **"IPv4 Address"** under your Wi-Fi adapter, e.g.:
```
Wireless LAN adapter Wi-Fi:
   IPv4 Address. . . . . . . . . . . : 192.168.1.10
```

> **Write down this IP address** — all other devices will use it to connect.

---

## 🚀 Step 4: Start the Server

### Option A: One-Click Start (Recommended)

Double-click **`start-quiz-bee.bat`** in the project folder.

The script will:
1. Check if a production build exists (`.next\standalone\server.js`)
2. If yes: start the production server bound to `0.0.0.0:3000`
3. If no: start the dev server as a fallback
4. Display the server URL (e.g., `http://192.168.1.10:3000`)
5. Show all panel URLs (Host, Moderator, Admin, Display)

> **Note:** The script prefers `npm`/`npx` on Windows. It will use `bun` only if it's installed.

### Option B: Manual Start (Command Prompt)

```cmd
:: Production mode (after build)
cd .next\standalone
set PORT=3000
set HOSTNAME=0.0.0.0
node server.js
```

```cmd
:: OR Development mode (slower, but no build needed)
npm run dev -- -H 0.0.0.0
```

### Option C: Using PM2 (for reliability — auto-restart on crash)

```cmd
:: Install PM2 globally
npm install -g pm2

:: Start the server
cd .next\standalone
set PORT=3000
set HOSTNAME=0.0.0.0
pm2 start server.js --name "quiz-bee"

:: Save PM2 config (auto-restart on reboot)
pm2 save
pm2 startup
```

### Option D: Create a Desktop Shortcut

1. Right-click on your desktop → **New** → **Shortcut**
2. Browse to `start-quiz-bee.bat` in the project folder
3. Name it "Quiz Bee Server"
4. Right-click the shortcut → **Properties** → **Advanced** → check **"Run as administrator"**
5. Double-click the shortcut to start the server anytime

---

## 📱 Step 5: Connect Devices

On each device, open a web browser and navigate to:

| Role | URL |
|------|-----|
| **Main menu** | `http://<HOST_IP>:3000` |
| **Game Host** | `http://<HOST_IP>:3000/#host` |
| **Game Moderator** | `http://<HOST_IP>:3000/#moderator` |
| **Game Master** | `http://<HOST_IP>:3000/#admin` |
| **Audience Display** | `http://<HOST_IP>:3000/#display` |

Replace `<HOST_IP>` with the host machine's IP address (e.g., `192.168.1.10`).

### Example URLs
```
http://192.168.1.10:3000          ← Main menu
http://192.168.1.10:3000/#host    ← Game Host
http://192.168.1.10:3000/#moderator  ← Moderator (mobile)
http://192.168.1.10:3000/#admin   ← Game Master
http://192.168.1.10:3000/#display ← Audience Display (projector)
```

### Tips
- **Bookmark** each URL on the respective device for quick access
- The **Audience Display** device should press `F` for fullscreen
- The **Moderator** panel can be installed as a PWA on phones (Add to Home Screen)
- Each panel shows a **connection badge** (green = connected, amber = reconnecting)
- If a device loses Wi-Fi briefly, it automatically reconnects and re-syncs

---

## 🎤 Step 6: Run the Competition

1. **Game Master** → set up questions & participants (or use seeded demo data)
   - Go to **App Settings** → configure Timer durations per round + custom sounds
   - Go to **Participants** → verify school/team assignments
2. **Audience Display** → open on the projector, press `F` for fullscreen
3. **Game Host** → select a round from the dropdown → click a question → **Show Question**
4. **Game Host** → **Start Timer** → countdown begins on all screens
5. **Game Moderator** → verify answers → tap **+points** for each school (from phone/tablet)
6. **Game Host** → **Reveal Answer** → explanation shows on audience display
7. Repeat for each question
8. **Game Host/Moderator** → toggle **Declare Winner** → champion revealed with confetti

---

## 🔧 Troubleshooting

### `'npm' is not recognized as an internal or external command`

Node.js is not installed or not in your PATH.

1. Reinstall Node.js from https://nodejs.org (LTS version)
2. Make sure **"Add to PATH"** is checked during installation
3. Close and reopen Command Prompt
4. Verify: `node --version` and `npm --version`

### `npx prisma` fails with "Cannot find module"

Run the install step again:
```cmd
npm install
npx prisma generate
```

### Devices can't connect to the server

1. **Check all devices are on the same Wi-Fi network**
2. **Verify the host machine's IP** — run `ipconfig` on the host machine
3. **Check Windows Firewall** — see [Firewall Configuration](#-firewall-configuration) below
4. **Test locally first** — open `http://localhost:3000` on the host machine's browser
5. **Try pinging** — from another device, `ping <HOST_IP>` should respond

### Server won't start

```cmd
:: Check if port 3000 is already in use
netstat -an | findstr :3000

:: Kill any process using port 3000, then restart
```

### Page loads but real-time doesn't work

- The connection badge should show "Connected" (green)
- If it shows "Reconnecting..." (amber), the server may have stopped
- Check the host machine's Command Prompt window for error messages
- The app automatically retries every 1-10 seconds (exponential backoff)

### Build fails with TypeScript errors

```cmd
:: Check for type errors
npx tsc --noEmit

:: Check for lint errors
npm run lint
```

Fix any errors, then rebuild: `npm run build`

### Fonts or styles look wrong

- This means external assets are being loaded — shouldn't happen in production
- Make sure you ran `npm run build` before starting
- The production build bundles all fonts and CSS locally

---

## 🛡️ Firewall Configuration

### Windows (Required for LAN Access)

By default, Windows Firewall blocks incoming connections. You need to allow port 3000:

#### Method 1: Command Prompt (fastest)

Open **Command Prompt as Administrator** and run:

```cmd
netsh advfirewall firewall add rule name="Quiz Bee Server" dir=in action=allow protocol=TCP localport=3000
```

#### Method 2: Windows Defender Firewall (GUI)

1. Press `Win+R`, type `wf.msc`, press Enter
2. Click **Inbound Rules** → **New Rule...**
3. Select **Port** → **TCP** → **Specific local ports: 3000**
4. Select **Allow the connection**
5. Check all profiles (Domain, Private, Public)
6. Name it **"Quiz Bee Server"**
7. Click **Finish**

#### Method 3: On first run

Windows may show a **"Windows Security Alert"** dialog when the server first starts:
- Check **"Private networks"** (and "Public networks" if using a public Wi-Fi)
- Click **"Allow access"**

### Mac
```bash
# macOS usually allows it automatically on first launch
# If blocked: System Settings → Network → Firewall → Options
# Allow the Node.js application
```

### Linux
```bash
# Ubuntu/Debian (ufw)
sudo ufw allow 3000/tcp
```

---

## 💾 Crash Recovery

The system automatically persists competition state to the local SQLite database every 10 seconds. This includes:

- Current round number
- Display mode (idle/question/scoreboard/winner)
- Participant scores
- Which questions have been asked (used flag)
- Timer duration and remaining time
- Answer revealed state
- Scoring activity log
- Round-by-round score history

### If the host machine crashes or loses power:

1. **Restart the machine**
2. **Double-click `start-quiz-bee.bat`** (or run `npm run start`)
3. The server will **automatically restore** the last saved state
4. All devices will **automatically reconnect** and see the restored state
5. The timer will NOT auto-resume (the host must click "Start Timer" again)

### Manual backup

Use **Game Master → Import/Export** to:
- Export a full JSON backup (questions, participants, scores, settings)
- Export results as PDF
- Export scoring activity log as CSV
- Restore from a backup file

---

## 📋 Quick Reference Card

Print this and keep it at the event:

```
┌──────────────────────────────────────────────────────┐
│         QUIZ BEE QUICK REFERENCE (Windows)           │
├──────────────────────────────────────────────────────┤
│                                                      │
│  1. Start server:  Double-click start-quiz-bee.bat   │
│  2. Note the IP shown (e.g., 192.168.1.10)           │
│                                                      │
│  URLs (replace with your IP):                        │
│  Host:      http://192.168.1.10:3000/#host           │
│  Moderator: http://192.168.1.10:3000/#moderator      │
│  Admin:     http://192.168.1.10:3000/#admin          │
│  Display:   http://192.168.1.10:3000/#display        │
│                                                      │
│  Press F for fullscreen on the Display               │
│                                                      │
│  Connection badge:                                   │
│  🟢 Connected  🟡 Reconnecting  🔴 Offline           │
│                                                      │
│  Firewall (run as Admin):                            │
│  netsh advfirewall firewall add rule name="Quiz Bee" │
│    dir=in action=allow protocol=TCP localport=3000   │
│                                                      │
│  If server crashes:                                  │
│  → Restart machine → run start-quiz-bee.bat          │
│  → State auto-restores from database                 │
│                                                      │
│  Build (one-time, needs internet):                   │
│  npm install && npm run build                        │
│                                                      │
└──────────────────────────────────────────────────────┘
```

---

## ❓ FAQ

**Q: Do I need Bun installed?**
A: No. This guide uses npm (included with Node.js). Bun is an optional faster alternative.

**Q: Can I use a phone as the host machine?**
A: No — the server needs to run Node.js. Use a Windows laptop or mini-PC.

**Q: How many devices can connect?**
A: 10-20 devices is comfortable on a standard router. The polling is lightweight (1.5s interval, small JSON payload with ETag/304 support).

**Q: Does the audience display need a separate device?**
A: Yes — it should be on a device connected to the projector. It can also be a second browser tab on the host machine, but a separate device is recommended.

**Q: What if the Wi-Fi router has no power?**
A: All devices lose connection (badge shows "Offline"). When power returns and the server restarts, devices auto-reconnect and state is restored from the database.

**Q: Can I use Bluetooth instead of Wi-Fi?**
A: No — the system uses HTTP over TCP/IP. Wi-Fi or Ethernet is required.

**Q: How do I update questions on-site?**
A: Use the Game Master panel → Questions tab. Changes are saved to the local database immediately.

**Q: Can the moderator score from their phone?**
A: Yes! Open `http://<HOST_IP>:3000/#moderator` on a phone. It's optimized for mobile with touch-friendly buttons, haptic feedback, and can be installed as a PWA (Add to Home Screen).

**Q: How do I set different timer durations per round?**
A: Game Master → App Settings → Timer Settings. Each round and question type has its own configurable duration (5-300 seconds).

**Q: Can I upload custom sound effects?**
A: Yes! Game Master → App Settings → Audio Settings. Upload MP3/WAV/OGG files for each trigger (tick, time's up, correct, wrong, etc.) and adjust volumes independently.

---

## 📝 Summary of npm Commands

| Task | Command |
|------|---------|
| Install dependencies | `npm install` |
| Generate Prisma client | `npx prisma generate` |
| Create/push database | `npx prisma db push` |
| Run migrations | `npx prisma migrate dev` |
| Seed demo data | `curl -X POST http://localhost:3000/api/seed` |
| Start dev server | `npm run dev` |
| Build for production | `npm run build` |
| Start production server | `npm run start` |
| Run lint | `npm run lint` |
| Type check | `npx tsc --noEmit` |
| Health check | `curl http://localhost:3000/api/health` |
| Open firewall port | `netsh advfirewall firewall add rule name="Quiz Bee" dir=in action=allow protocol=TCP localport=3000` |

---

> 🎉 **You're ready!** Install Node.js, run `npm install && npm run build`, start the server, share the URL, and run your quiz bee competition — completely offline on Windows.
