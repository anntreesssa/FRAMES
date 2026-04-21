#!/usr/bin/env python3
"""
Check columns in child tables
"""

import sqlite3
import os

def check_columns():
    """Check columns in child tables"""
    
    db_path = os.path.join('instance', 'database.db')
    
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        tables = ['tbl_activity_child', 'tbl_publication_child', 'tbl_patent_child', 'tbl_achievement_child']
        
        for table in tables:
            print(f'\n{table} columns:')
            cursor.execute(f'PRAGMA table_info({table})')
            columns = cursor.fetchall()
            for col in columns:
                print(f'  - {col[1]} ({col[2]})')
                
    except sqlite3.Error as e:
        print(f"Database error: {e}")
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    check_columns()