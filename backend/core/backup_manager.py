import os
import shutil
import sys
from pathlib import Path
from datetime import datetime
from django.conf import settings

def get_db_file_path():
    """Returns the Path to the SQLite database file if using SQLite."""
    if 'default' not in settings.DATABASES:
        return None
    db_config = settings.DATABASES['default']
    if db_config.get('ENGINE') == 'django.db.backends.sqlite3':
        return Path(db_config['NAME'])
    return None

def get_backup_dir():
    """Returns the backups directory path. Saved in the directory where the app is executed."""
    if getattr(sys, 'frozen', False):
        # Packaged exe: backups folder lives next to the executable
        base_dir = Path(sys.executable).parent
    else:
        # Dev environment: backups folder lives in project root
        base_dir = settings.BASE_DIR.parent
    
    backup_dir = base_dir / 'backups'
    backup_dir.mkdir(parents=True, exist_ok=True)
    return backup_dir

def create_backup(suffix="rolling"):
    """Creates a timestamped backup copy of the SQLite database."""
    db_path = get_db_file_path()
    if not db_path or not db_path.exists():
        return None
    
    backup_dir = get_backup_dir()
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_filename = f"db_backup_{timestamp}_{suffix}.sqlite3"
    backup_path = backup_dir / backup_filename
    
    try:
        shutil.copy2(db_path, backup_path)
        print(f"[Backup] Successfully created database backup: {backup_path.name}")
        return backup_path
    except Exception as e:
        print(f"[Backup] Error creating database backup: {e}")
        return None

def rotate_backups():
    """Retains only the 5 most recent rolling backups, deleting older ones."""
    backup_dir = get_backup_dir()
    try:
        # Match all rolling backup files
        backups = sorted(
            [f for f in backup_dir.glob("db_backup_*_rolling.sqlite3") if f.is_file()],
            key=os.path.getmtime
        )
        
        # Rotate out files if more than 5 exist
        if len(backups) > 5:
            to_delete = backups[:-5]
            for f in to_delete:
                try:
                    f.unlink()
                    print(f"[Backup] Rotated old backup: {f.name}")
                except Exception as e:
                    print(f"[Backup] Error deleting old backup {f.name}: {e}")
    except Exception as e:
        print(f"[Backup] Error during backup rotation: {e}")

def restore_backup(backup_filename):
    """Restores the SQLite database from a given backup file in the backups folder."""
    db_path = get_db_file_path()
    if not db_path:
        return False, "Not using SQLite database. Restore is only supported for SQLite."
    
    backup_dir = get_backup_dir()
    backup_path = backup_dir / backup_filename
    
    if not backup_path.exists():
        return False, f"Backup file {backup_filename} not found."
    
    try:
        # Create a safety backup of active database before overwrite
        shutil.copy2(db_path, backup_dir / "db_backup_pre_restore_safety.sqlite3")
        
        # Overwrite the active database file
        shutil.copy2(backup_path, db_path)
        return True, "Database successfully restored from backup."
    except Exception as e:
        return False, f"Failed to restore backup: {str(e)}"

def take_pre_migration_snapshot():
    """Takes a special snapshot before migrations run in case of database update failure."""
    db_path = get_db_file_path()
    if not db_path or not db_path.exists():
        return
    backup_dir = get_backup_dir()
    try:
        shutil.copy2(db_path, backup_dir / "db_pre_migration.sqlite3")
        print("[Backup] Pre-migration safety snapshot created.")
    except Exception as e:
        print(f"[Backup] Pre-migration snapshot failed: {e}")

def restore_pre_migration_snapshot():
    """Restores from the pre-migration snapshot in case of a crash or migration failure."""
    db_path = get_db_file_path()
    if not db_path:
        return
    backup_dir = get_backup_dir()
    snapshot_path = backup_dir / "db_pre_migration.sqlite3"
    if snapshot_path.exists():
        try:
            shutil.copy2(snapshot_path, db_path)
            print("[Backup] Successfully rolled back to pre-migration snapshot after crash.")
        except Exception as e:
            print(f"[Backup] Rollback to pre-migration snapshot failed: {e}")
