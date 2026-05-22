@echo off
echo Starting Tendy Financial Management System...
echo.

:: Start Django backend
echo [Backend] Starting Django on http://localhost:8000 ...
start "Django Backend" cmd /k "cd /d "%~dp0backend" && call venv\Scripts\activate.bat && python manage.py runserver"

:: Wait 2 seconds for backend to start
timeout /t 2 /nobreak >nul

:: Start Vite frontend
echo [Frontend] Starting Vite on http://localhost:5173 ...
start "Vite Frontend" cmd /k "cd /d "%~dp0" && npm run dev"

echo.
echo Both servers started!
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:5173
echo   Admin:    http://localhost:8000/admin
echo.
pause
