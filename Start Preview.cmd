@echo off
title Udvexa preview link (keep this window open)
cd /d "%~dp0"
node scripts\preview.mjs
echo.
echo The preview link has stopped. Press any key to close this window.
pause >nul
