"""Migration: Add is_active column to tbl_activity_type"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ['DATABASE_URL'] = 'mysql+pymysql://root:anntreessa@localhost:3306/frames_db'

from app import app, db
from sqlalchemy import text

with app.app_context():
    try:
        result = db.session.execute(text("SHOW COLUMNS FROM tbl_activity_type LIKE 'is_active'"))
        exists = result.fetchone()
        if exists:
            print("Column 'is_active' already exists. No changes needed.")
        else:
            db.session.execute(text(
                "ALTER TABLE tbl_activity_type ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1"
            ))
            db.session.commit()
            print("SUCCESS: is_active added to tbl_activity_type (all existing types set to Active).")

        # Verify
        result = db.session.execute(text("SELECT activity_type_id, activity_type_name, is_active FROM tbl_activity_type LIMIT 5"))
        rows = result.fetchall()
        print("\nSample rows:")
        for row in rows:
            print(f"  ID={row[0]}, Name={row[1]}, is_active={row[2]}")
        print("\nDone.")
    except Exception as e:
        print(f"Error: {e}")
