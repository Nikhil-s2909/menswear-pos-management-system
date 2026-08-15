@echo off
TITLE Stop Men's Wear POS Server
echo [STATUS] Stopping Men's Wear POS Backend and Frontend Services...
taskkill /F /IM python.exe /T 2>nul
taskkill /F /IM node.exe /T 2>nul
echo [SUCCESS] Server stopped successfully.
pause
