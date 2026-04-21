import pymysql

# Database connection
connection = pymysql.connect(
    host='localhost',
    user='root',
    password='anntreessa',
    database='frames_db'
)

cursor = connection.cursor()

print("=" * 70)
print("REVERTING PASSWORDS TO PLAIN TEXT")
print("=" * 70)

# Update all passwords back to plain text
cursor.execute("UPDATE tbl_login SET password = 'faculty123'")

connection.commit()

# Verify
cursor.execute("SELECT login_id, username, password, login_type FROM tbl_login")
results = cursor.fetchall()

print("\nUpdated records:\n")
for row in results:
    login_id, username, password, login_type = row
    print(f"✓ ID: {login_id} | Username: {username} | Password: {password} | Type: {login_type}")

print("\n" + "=" * 70)
print("✓ ALL PASSWORDS REVERTED TO PLAIN TEXT!")
print("=" * 70)
print("\nYou can now login with:")
print("  Username: anna")
print("  Password: faculty123")
print("\nYou can set any plain text password you want directly in the database!")

cursor.close()
connection.close()
