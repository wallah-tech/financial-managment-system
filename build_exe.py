import os
import sys
import shutil
import subprocess
from pathlib import Path

def run_cmd(args, cwd=None):
    """Helper to run a shell command and print stdout/stderr outputs."""
    print(f"[Build] Running: {' '.join(args)}")
    res = subprocess.run(args, cwd=cwd, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"[Build Error] Command failed:\n{res.stderr}")
        return False
    print(res.stdout)
    return True

def build():
    # 1. Install pyinstaller and waitress in the active virtual environment
    print("[Build] Ensuring pyinstaller and waitress are installed...")
    pip_exe = Path(sys.executable).parent / "pip.exe"
    
    # Install dependencies
    if not run_cmd([str(pip_exe), "install", "pyinstaller", "waitress"]):
        print("[Build Error] Failed to install pyinstaller/waitress packages.")
        sys.exit(1)

    # 2. Run Django collectstatic to bundle admin themes
    print("[Build] Collecting Django admin static files...")
    manage_py = Path(__file__).parent / "backend" / "manage.py"
    
    # Run Django collectstatic
    if not run_cmd([sys.executable, str(manage_py), "collectstatic", "--noinput"]):
        print("[Build Error] Failed to collect Django static files.")
        sys.exit(1)

    # 3. Create a clean temp folder for PyInstaller packaging
    print("[Build] Preparing clean package directories...")
    temp_dir = Path(__file__).parent / "build_temp"
    if temp_dir.exists():
        shutil.rmtree(temp_dir)
    temp_dir.mkdir()
    
    # Copy backend folder excluding venv, __pycache__, local DB file and environment configs
    temp_backend = temp_dir / "backend"
    temp_backend.mkdir()
    
    backend_src = Path(__file__).parent / "backend"
    ignore_patterns = shutil.ignore_patterns('venv', '__pycache__', 'db.sqlite3', '.env', '.git')
    
    for item in backend_src.iterdir():
        if item.name in ['venv', '__pycache__', 'db.sqlite3', '.env', '.git']:
            continue
        if item.is_dir():
            shutil.copytree(item, temp_backend / item.name, ignore=ignore_patterns)
        else:
            shutil.copy2(item, temp_backend / item.name)

    # Copy React dist folder containing production-compiled frontend
    temp_dist = temp_dir / "dist"
    shutil.copytree(Path(__file__).parent / "dist", temp_dist)

    # 4. Trigger PyInstaller compilation
    print("[Build] Compiling standalone executable with PyInstaller...")
    
    # Define PyInstaller data copying arguments (source;destination inside exe)
    data_backend = f"{temp_backend};backend"
    data_dist = f"{temp_dist};dist"
    
    pyinstaller_exe = Path(sys.executable).parent / "pyinstaller.exe"
    
    args = [
        str(pyinstaller_exe),
        "--noconfirm",
        "--name=TendyFinManagement",
        "--clean",
        "--onefile",  # Generate a single-file executable for ultimate portability!
        f"--add-data={data_backend}",
        f"--add-data={data_dist}",
        "--hidden-import=waitress",
        "--hidden-import=django.views.static",
        "--hidden-import=django.views.generic.base",
        "--hidden-import=django.db.backends.sqlite3.base",
        "--collect-all=corsheaders",
        "--collect-all=rest_framework",
        "--collect-all=rest_framework_simplejwt",
        "--collect-all=django_filters",
        "--collect-all=dj_database_url",
        "--collect-all=decouple",
        "launcher.py"
    ]


    
    success = run_cmd(args)
    
    # 5. Clean up build_temp folder
    print("[Build] Cleaning up temporary build files...")
    if temp_dir.exists():
        shutil.rmtree(temp_dir)
        
    if success:
        print("\n" + "=" * 60)
        print("    Standalone Executable Built Successfully!")
        print("=" * 60)
        print("    Single File Executable: dist/TendyFinManagement.exe")
        print("    Database Backup folder: backups/")
        print("=" * 60 + "\n")
    else:
        print("[Build Error] PyInstaller compilation failed.")
        sys.exit(1)
        
if __name__ == "__main__":
    build()
