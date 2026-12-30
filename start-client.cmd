@echo off
cd /d "%~dp0client"
if not exist node_modules\ npm ci
npm run dev
pause
