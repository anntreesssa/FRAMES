#!/usr/bin/env python3
"""
Database migration script to add description fields to child tables
"""

import sqlite3
import os

def add_description_fields():
    """Add description columns to all child tables"""
    
    # Database path
    db_path = os.path.join('instance', 'database.db')
    
    if not os.path.exists(db_path):
        print(f"Database not found at {db_path}")
        return False
    
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # List of tables to add description field to
        tables = [
            'tbl_activity_child',
            'tbl_publication_child', 
            'tbl_patent_child',
            'tbl_achievement_child'
        ]
        
        for table in tables:
            try:
                # Check if description column already exists
                cursor.execute(f"PRAGMA table_info({table})")
                columns = [column[1] for column in cursor.fetchall()]
                
                if 'description' not in columns:
                    # Add description column
                    cursor.execute(f"ALTER TABLE {table} ADD COLUMN description TEXT")
                    print(f"✓ Added description column to {table}")
                else:
                    print(f"✓ Description column already exists in {table}")
                    
            except sqlite3.Error as e:
                print(f"✗ Error adding description to {table}: {e}")
        
        # Commit changes
        conn.commit()
        print("\n✓ Database migration completed successfully!")
        
    except sqlite3.Error as e:
        print(f"✗ Database error: {e}")
        return False
    finally:
        if conn:
            conn.close()
    
    return True

if __name__ == "__main__":
    print("Adding description fields to database...")
    add_description_fields()