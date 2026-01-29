@echo off
echo ============================================================
echo   Medication Scanning Compliance Dashboard
echo ============================================================
echo.

:: Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed!
    echo.
    echo Please install Node.js from: https://nodejs.org
    echo Download the LTS version and run the installer.
    echo.
    pause
    exit /b 1
)

:: Check if node_modules exists
if not exist "node_modules" (
    echo Installing dependencies for first time setup...
    echo This may take a minute...
    echo.
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo ERROR: Failed to install dependencies.
        echo Please check your internet connection and try again.
        pause
        exit /b 1
    )
    echo.
    echo Dependencies installed successfully!
    echo.
)

echo Starting the dashboard...
echo.
echo ============================================================
echo   Dashboard will open at: http://localhost:3000
echo   Press Ctrl+C to stop the server
echo ============================================================
echo.

:: Start the server
node server.js
