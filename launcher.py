import os
import sys
import shutil
import threading
import time
import webbrowser
from pathlib import Path

# Setup paths for packaged vs dev mode
if getattr(sys, 'frozen', False):
    # Packaged mode: running inside PyInstaller bundle
    ROOT_DIR = Path(sys.executable).parent
    BUNDLE_DIR = Path(sys._MEIPASS)
    # Add backend to sys.path so we can import django config and modules
    sys.path.insert(0, str(BUNDLE_DIR / 'backend'))
else:
    # Dev mode
    ROOT_DIR = Path(__file__).parent
    sys.path.insert(0, str(ROOT_DIR / 'backend'))

# PyInstaller bundle helper: Force PyInstaller static analysis to collect backend dependencies
if False:
    import dj_database_url
    import decouple
    import rest_framework
    import rest_framework_simplejwt
    import corsheaders
    import django_filters
    import PIL
    import waitress
    import django.db.backends.sqlite3.base


# Configure Django environment settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

# Initialize Django
import django
django.setup()

from django.conf import settings
from django.core.management import call_command
from core import backup_manager

def run_database_updates():
    """Runs automated rolling backup, takes safety snapshot, and runs migrations."""
    print("=" * 60)
    print("         Tendy Financial Management System Launcher")
    print("=" * 60)
    
    # 1. Take a rolling backup on startup (only if SQLite is active)
    db_path = backup_manager.get_db_file_path()
    if db_path and db_path.exists():
        print("[System] Creating rolling database backup...")
        backup_manager.create_backup(suffix="rolling")
        backup_manager.rotate_backups()
    
    # 2. Take a pre-migration safety snapshot in case migration crashes
    if db_path and db_path.exists():
        backup_manager.take_pre_migration_snapshot()
        
    print("[System] Verifying and updating database schemas...")
    try:
        # Run migrations
        call_command('migrate', interactive=False)
        print("[System] Database schemas are up to date.")
    except Exception as e:
        print(f"\n[CRITICAL ERROR] Database update crashed: {e}")
        if db_path and db_path.exists():
            print("[System] Initiating automatic recovery to safety snapshot...")
            backup_manager.restore_pre_migration_snapshot()
        print("[System] Press enter to exit.")
        input()
        sys.exit(1)

    # 3. Auto-seed if database is empty (no users exist)
    try:
        from django.contrib.auth import get_user_model
        User = get_user_model()
        if not User.objects.exists():
            print("[System] New environment detected. Seeding default administration accounts and groups...")
            import seed
            print("[System] Database seeded successfully!")
    except Exception as e:
        print(f"[Warning] Failed to check/run seeding: {e}")

def open_browser():
    """Waits for waitress to start, then launches the web browser."""
    time.sleep(1.5)
    print("[System] Launching web browser to http://localhost:8000 ...")
    webbrowser.open("http://localhost:8000")

def start_server():
    """Starts the Waitress WSGI production server on port 8000."""
    from waitress import serve
    from config.wsgi import application
    
    print("\n[System] Application server is running.")
    print("------------------------------------------------------------")
    print("  URL: http://localhost:8000")
    print("  Admin Portal: http://localhost:8000/admin")
    print("  To shut down, close this console window.")
    print("------------------------------------------------------------\n")
    
    # Run the Waitress WSGI server
    serve(application, host='127.0.0.1', port=8000, threads=6)

if __name__ == "__main__":
    # Prepare database
    run_database_updates()
    
    # Launch web browser in a background thread
    browser_thread = threading.Thread(target=open_browser, daemon=True)
    browser_thread.start()
    
    # Collect static files into backend/staticfiles if in dev mode
    # so we don't have to manually collect them
    if not getattr(sys, 'frozen', False):
        try:
            print("[System] Collecting admin static files...")
            call_command('collectstatic', '--noinput', verbosity=0)
        except Exception as e:
            print(f"[Warning] Failed to collect static files: {e}")
            
    # Start production WSGI web server (blocks main thread)
    try:
        start_server()
    except Exception as e:
        print(f"[CRITICAL ERROR] Failed to start server: {e}")
        print("Press enter to exit.")
        input()
