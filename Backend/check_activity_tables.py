#!/usr/bin/env python3
"""
Check activity-related tables
"""

import sqlite3
import os

def check_activity_tables():
    """Check activity-related tables"""
    
    db_path = os.path.join('instance', 'database.db')
    
    if not os.path.exists(db_path):
        print(f"Database not found at {db_path}")
        return
    
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Get all table names containing activity or publication
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND (name LIKE '%activity%' OR name LIKE '%publication%') ORDER BY name;")
        tables = cursor.fetchall()
        
        print("Activity/Publication related tables:")
        for table in tables:
            print(f"  - {table[0]}")
            
        # Try to create the missing tables using the app context
        print("\nTrying to create missing tables...")
        
    except sqlite3.Error as e:
        print(f"Database error: {e}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    check_activity_tables()