@echo off
title Bhanwarlal Dhanraj Bhatia - Inventory Management
color 0A
cd /d "%~dp0"

echo ====================================================================
echo    BHANWARLAL DHANRAJ BHATIA - INVENTORY ^& GODOWN SYSTEM
echo ====================================================================
echo.

:: 1. Add standard Node.js installation paths to current session PATH
if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
)
if exist "C:\Program Files (x86)\nodejs\node.exe" (
    set "PATH=C:\Program Files (x86)\nodejs;%PATH%"
)
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" (
    set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
)
if exist "%APPDATA%\npm" (
    set "PATH=%APPDATA%\npm;%PATH%"
)

:: 2. Check if Node.js is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    color 0C
    echo --------------------------------------------------------------------
    echo [ERROR] Node.js is not installed on this computer!
    echo --------------------------------------------------------------------
    echo To run this application, Node.js must be installed once.
    echo.
    echo Opening the official Node.js download page in your browser...
    start https://nodejs.org/en/download
    echo.
    echo Steps:
    echo 1. Download and install the LTS version of Node.js.
    echo 2. Once installation completes, double-click this start.bat again.
    echo --------------------------------------------------------------------
    echo.
    pause
    exit /b 1
)

:: 2.5 Check & install remote updates from GitHub (if configured & online)
if exist "updater.cjs" (
    node updater.cjs
    echo.
)

:: 3. Launch browser after a short delay in background
echo [INFO] Starting Local Server at http://localhost:5173 ...
echo [INFO] Press Ctrl + C in this window to stop the server when done.
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5173"

:: 4. Run application
:: If pre-built dist folder exists, run zero-dependency server.cjs (Fastest & 100%% reliable)
if exist "dist\index.html" (
    if exist "server.cjs" (
        node server.cjs
        goto end
    )
)

:: Fallback: If dist does not exist, install packages and run Vite dev server
if not exist "node_modules\" (
    echo [INFO] First-time setup: Installing required packages...
    call npm install
    if %errorlevel% neq 0 (
        color 0C
        echo.
        echo [ERROR] Failed to install packages. Please check your internet connection.
        pause
        exit /b 1
    )
)

call npm run dev -- --port 5173

:end
if %errorlevel% neq 0 (
    echo.
    echo [INFO] Server stopped.
    pause
)
