@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

echo.
echo ============================================================
echo  NOTHING / CATALOG API - one-step setup for a new computer
echo ============================================================
echo.

cd /d "%~dp0"

echo [1/5] Checking Node.js ...
node -v >nul 2>&1
if errorlevel 1 (
    echo   ERROR: Node.js not found. Install Node.js 20+ from https://nodejs.org
    pause
    exit /b 1
)
echo   OK

echo [2/5] Installing dependencies ^(first run only^) ...
if not exist "node_modules\" (
    call npm.cmd install
    if errorlevel 1 (
        echo   ERROR: npm install failed. Check your internet connection.
        pause
        exit /b 1
    )
) else (
    echo   Already installed, skipping.
)

echo.
echo [3/5] Database connection
echo   If you use Neon / Supabase, paste the full connection string.
echo   Example: postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
echo.
set /p DBURL=  DATABASE_URL: 
if "!DBURL!"=="" (
    echo   ERROR: DATABASE_URL is required.
    pause
    exit /b 1
)

set /p JWT=  JWT_SECRET ^(press Enter to generate^): 
if "!JWT!"=="" set JWT=nothing-catalog-local-secret-2026-change-me

(
echo DATABASE_URL="!DBURL!"
echo JWT_SECRET="!JWT!"
echo JWT_EXPIRES_IN="1h"
echo PORT=3000
echo NODE_ENV="development"
echo CORS_ORIGIN="*"
echo RATE_LIMIT_MAX=300
) > .env
echo   .env written ^(do NOT commit this file^)

echo [4/5] Applying migrations and seed ...
call npx.cmd prisma generate
if errorlevel 1 goto fail
call npx.cmd prisma migrate deploy
if errorlevel 1 goto fail
call npm.cmd run db:seed
if errorlevel 1 goto fail

echo [5/5] Running self-check ...
call npm.cmd test

echo.
echo ============================================================
echo  SETUP COMPLETE
echo  Now open two terminals in this folder and run:
echo    1^) npm.cmd start        -^> API on http://localhost:3000
echo    2^) npm.cmd run db:studio -^> tables on http://localhost:5555
echo  Repository: https://github.com/Sven-itTT/nothing-catalog-api
echo ============================================================
echo.
pause
exit /b 0

:fail
echo.
echo   ERROR: database step failed.
echo   Check that DATABASE_URL is correct and the database is reachable.
echo   For Neon/Supabase, copy the full connection string including ?sslmode=require
echo.
pause
exit /b 1
