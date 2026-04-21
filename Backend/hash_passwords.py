import pymysql
from werkzeug.security import generate_password_hash

# Database connection
connection = pymysql.connect(
    host='localhost',
    user='root',
    password='anntreessa',
    database='frames_db'
)

cursor = connection.cursor()

print("=" * 70)
print("UPDATING PASSWORDS IN DATABASE")
print("=" * 70)

# Get all records
cursor.execute("SELECT login_id, username, password FROM tbl_login")
records = cursor.fetchall()

for login_id, username, plain_password in records:
    # Hash the password
    hashed_password = generate_password_hash(plain_password, method='pbkdf2:sha256')
    
    # Update the database
    cursor.execute(
        "UPDATE tbl_login SET password = %s WHERE login_id = %s",
        (hashed_password, login_id)
    )
    
    print(f"\n✓ Updated user: {username}")
    print(f"  Plain text: {plain_password}")
    print(f"  Hashed to: {hashed_password[:60]}...")

# Commit the changes
connection.commit()

print("\n" + "=" * 70)
print("✓ ALL PASSWORDS SUCCESSFULLY HASHED AND UPDATED!")
print("=" * 70)
print("\nYou can now login with:")
print("  Username: anna")
print("  Password: faculty123")

cursor.close()
connection.close()
