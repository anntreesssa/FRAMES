"""
Run this to add is_active column to tbl_dept using Flask app context.
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

os.environ['DATABASE_URL'] = 'mysql+pymysql://root:anntreessa@localhost:3306/frames_db'

from app import app, db
from sqlalchemy import text

with app.app_context():
    try:
        # Check if column exists
        result = db.session.execute(text("SHOW COLUMNS FROM tbl_dept LIKE 'is_active'"))
        exists = result.fetchone()
        
        if exists:
            print("Column 'is_active' already exists in tbl_dept. No changes needed.")
        else:
            db.session.execute(text(
                "ALTER TABLE tbl_dept ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Active=1, Inactive=0'"
            ))
            db.session.commit()
            print("SUCCESS: Column 'is_active' added to tbl_dept with default value 1 (Active).")
        
        # Verify
        result = db.session.execute(text("SELECT dept_id, dept_name, is_active FROM tbl_dept LIMIT 5"))
        rows = result.fetchall()
        print("\nSample rows:")
        for row in rows:
            print(f"  ID={row[0]}, Name={row[1]}, is_active={row[2]}")
            
        print("\nMigration complete.")
    except Exception as e:
        print(f"Error: {e}")
