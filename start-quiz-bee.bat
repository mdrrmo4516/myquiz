@echo off
REM ============================================================
REM Quiz Bee Competition System — One-Click Start Script (Windows)
REM ============================================================
REM This script starts the Quiz Bee server on the local machine.
REM Other devices on the same Wi-Fi/LAN can connect via:
REM   http://<this-machine's-IP>:3000
REM
REM Prerequisites: Node.js 18+ installed (includes npm)
REM Download from: https://nodejs.org
REM ============================================================

title Quiz Bee Competition System

echo.
echo  ========================================
echo    Quiz Bee Competition System
echo    Starting Local Server...
echo  ========================================
echo.

REM Navigate to the script directory
cd /d "%~dp0"

REM Check if .next/standalone exists (production build)
if exist ".next\standalone\server.js" (
    echo  Starting production server...
    cd .next\standalone
    set PORT=3000
    set HOSTNAME=0.0.0.0
    node server.js
) else if exist "package.json" (
    echo  No production build found. Starting dev server...
    echo  ^(For production use, run: npm run build first^)
    echo.

    REM Prefer npx (comes with Node.js)
    where npx >nul 2>&1
    if %errorlevel% == 0 (
        npx next dev -H 0.0.0.0
    ) else (
        REM Check for bun as fallback
        where bun >nul 2>&1
        if %errorlevel% == 0 (
            bun run dev -- -H 0.0.0.0
        ) else (
            echo  Error: Neither 'npx' nor 'bun' is installed.
            echo  Please install Node.js 18+ from https://nodejs.org
            pause
            exit /b 1
        )
    )
) else (
    echo  Error: Not in the Quiz Bee project directory.
    pause
    exit /b 1
)

REM Get local IP address
echo.
echo  ========================================
echo    Server is running!
echo  ========================================
echo.
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
    set LOCAL_IP=%%a
    set LOCAL_IP=%LOCAL_IP: =%
    goto :foundip
)
:foundip
if defined LOCAL_IP (
    echo    Main URL:     http://%LOCAL_IP%:3000
    echo    Host Panel:   http://%LOCAL_IP%:3000/#host
    echo    Moderator:    http://%LOCAL_IP%:3000/#moderator
    echo    Admin:        http://%LOCAL_IP%:3000/#admin
    echo    Display:      http://%LOCAL_IP%:3000/#display
) else (
    echo    Main URL:     http://localhost:3000
    echo    ^(Could not detect LAN IP - check your network settings^)
)
echo.
echo    Share the Main URL with other devices on the same Wi-Fi.
echo    Press Ctrl+C to stop the server.
echo.
pause
