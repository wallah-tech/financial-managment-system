@echo off
echo ==============================================
echo   Tendy Financial Management System Setup
echo ==============================================
echo.

cd /d "%~dp0backend"

echo [1/5] Creating Python virtual environment...
python -m venv venv
call venv\Scripts\activate.bat

echo [2/5] Installing Python dependencies...
pip install -r requirements.txt

echo [3/5] Running database migrations...
python manage.py makemigrations core
python manage.py makemigrations members
python manage.py makemigrations finance
python manage.py makemigrations loans
python manage.py makemigrations audit
python manage.py makemigrations reports
python manage.py migrate

echo [4/5] Seeding sample data...
python seed.py

echo [5/5] Setup complete!
echo.
echo --- LOGIN CREDENTIALS ---
echo   superadmin@tendyfin.com  /  Admin@1234
echo   admin@wov.com            /  Admin@1234
echo   finance@wov.com          /  Admin@1234
echo -------------------------
echo.
echo Run 'start_servers.bat' to launch both servers.
pause
