import psycopg2
passwords = ['', 'postgres', 'admin', 'root', 'password', '1234', '123456']
for pwd in passwords:
    try:
        conn = psycopg2.connect(host="localhost", user="postgres", password=pwd, connect_timeout=2)
        print(f"SUCCESS: password is '{pwd}'")
        conn.close()
        break
    except Exception as e:
        pass
else:
    print("Failed to find password")
