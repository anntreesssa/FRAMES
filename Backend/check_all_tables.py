#!/usr/bin/env python3
"""
Check all tables in the database
"""

import sqlite3
import os

def check_all_tables():
    """List all tables in the database"""
    
    # Database path
    db_path = os.path.join('instance', 'database.db')
    
    if not os.path.exists(db_path):
        print(f"Database not found at {db_path}")
        return
    
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Get all table names
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;")
        tables = cursor.fetchall()
        
        print("All tables in database:")
        for table in tables:
            print(f"  - {table[0]}")
            
        print(f"\nTotal tables: {len(tables)}")
        
        # Check if our new tables exist
        new_tables = ['tbl_activity_master', 'tbl_activity_child', 'tbl_publication_child', 'tbl_patent_child', 'tbl_achievement_child']
        print(f"\nChecking for new tables:")
        for table_name in new_tables:
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name=?", (table_name,))
            exists = cursor.fetchone()
            if exists:
                print(f"  ✓ {table_name} exists")
                # Show columns
                cursor.execute(f"PRAGMA table_info({table_name})")
                columns = cursor.fetchall()
                for col in columns:
                    print(f"    - {col[1]} ({col[2]})")
            else:
                print(f"  ✗ {table_name} does not exist")
        
    except sqlite3.Error as e:
        print(f"Database error: {e}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    check_all_tables()