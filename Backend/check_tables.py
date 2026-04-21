#!/usr/bin/env python3
"""
Check what tables exist in the database
"""

import sqlite3
import os

def check_tables():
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
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = cursor.fetchall()
        
        print("Tables in database:")
        for table in tables:
            print(f"  - {table[0]}")
            
        # Check structure of a few key tables
        for table_name in ['tbl_activity_child', 'tbl_publication_child', 'tbl_patent_child', 'tbl_achievement_child']:
            try:
                cursor.execute(f"PRAGMA table_info({table_name})")
                columns = cursor.fetchall()
                if columns:
                    print(f"\nColumns in {table_name}:")
                    for col in columns:
                        print(f"  - {col[1]} ({col[2]})")
            except sqlite3.Error:
                print(f"\n{table_name} does not exist")
        
    except sqlite3.Error as e:
        print(f"Database error: {e}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    check_tables()