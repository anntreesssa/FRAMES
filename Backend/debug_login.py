import pymysql
from werkzeug.security import generate_password_hash, check_password_hash
import json

# Database connection
connection = pymysql.connect(
    host='localhost',
    user='root',
    password='anntreessa',
    database='frames_db'
)

cursor = connection.cursor()

# Check what's in tbl_login
print("=" * 60)
print("CHECKING tbl_login TABLE")
print("=" * 60)

cursor.execute("SELECT login_id, username, password, login_type FROM tbl_login")
results = cursor.fetchall()

if results:
    print(f"\nFound {len(results)} records:\n")
    for row in results:
        login_id, username, password, login_type = row
        print(f"ID: {login_id}")
        print(f"Username: {username}")
        print(f"Password (stored): {password[:50]}..." if len(password) > 50 else f"Password (stored): {password}")
        print(f"Login Type: {login_type}")
        print("-" * 60)
else:
    print("\nNo records found in tbl_login!")

# Now test the login logic
print("\n" + "=" * 60)
print("TESTING LOGIN WITH: username='anna', password='faculty123'")
print("=" * 60)

test_username = "anna"
test_password = "faculty123"

cursor.execute("SELECT login_id, username, password, login_type FROM tbl_login WHERE username = %s", (test_username,))
user = cursor.fetchone()

if user:
    login_id, username, password_hash, login_type = user
    print(f"\n✓ Found user: {username}")
    print(f"  Stored hash: {password_hash[:50]}...")
    print(f"  Login type: {login_type}")
    
    # Test if password matches
    try:
        is_match = check_password_hash(password_hash, test_password)
        print(f"\n  Password match (hashed)? {is_match}")
    except Exception as e:
        print(f"\n  ✗ Error checking hashed password: {e}")
        print(f"  This might mean the password is NOT hashed in the database!")
else:
    print(f"\n✗ User '{test_username}' not found in database!")

# Show how to properly hash passwords
print("\n" + "=" * 60)
print("HOW TO FIX: HASH YOUR PASSWORDS")
print("=" * 60)

print(f"\nTo properly authenticate, passwords must be hashed.")
print(f"Here's how to hash 'faculty123':\n")

hashed = generate_password_hash("faculty123")
print(f"Hashed password: {hashed}\n")

print("To update the database with hashed password, run this SQL:")
print(f"\nUPDATE tbl_login SET password = '{hashed}' WHERE username = 'anna';")

cursor.close()
connection.close()
