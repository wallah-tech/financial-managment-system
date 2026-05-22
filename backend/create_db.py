import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

conn = psycopg2.connect(host="localhost", user="postgres", password="admin", dbname="postgres")
conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
cursor = conn.cursor()

cursor.execute("SELECT 1 FROM pg_catalog.pg_database WHERE datname = 'tendy_fin_db'")
exists = cursor.fetchone()
if not exists:
    cursor.execute("CREATE DATABASE tendy_fin_db")
    print("Database tendy_fin_db created successfully.")
else:
    print("Database tendy_fin_db already exists.")

cursor.close()
conn.close()
