@echo off
TITLE Mens Wear POS Local Server
COLOR 0A

echo =========================================================================
echo               MENS WEAR RETAIL POS AND SHOP MANAGEMENT SYSTEM
echo =========================================================================
echo.

:: Detect Host Local Network IP Address
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4 Address"') do (
    set LOCAL_IP=%%a
    goto :ip_found
)
:ip_found
set LOCAL_IP=%LOCAL_IP: =%

echo [STATUS] Host Machine Local Network IP Address: %LOCAL_IP%
echo.
echo =========================================================================
echo  ACCESS POS APPLICATION FROM ANY LOCAL WI-FI DEVICE AT:
echo.
echo  Billing PCs / Tablets / Phones:  http://%LOCAL_IP%:5173
echo  Backend REST API Endpoint:       http://%LOCAL_IP%:8000/api/
echo =========================================================================
echo.

echo [1/2] Starting Django REST Backend Server on port 8000...
start /b "" ".\venv\Scripts\python.exe" "backend\manage.py" runserver 0.0.0.0:8000

echo [2/2] Starting Vite POS Frontend Server on port 5173...
cd frontend
start /b "" npm run dev -- --host 0.0.0.0
cd ..

echo.
echo [SUCCESS] Both Backend and Frontend Services are starting up!
echo Keep this window open while using the POS System.
echo Access POS in browser at http://localhost:5173/
pause
