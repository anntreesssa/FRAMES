#!/usr/bin/env python3
"""
Add description columns to MySQL database tables
"""

from app import app
from models import db
from sqlalchemy import text

def add_description_columns():
    """Add description columns to all child tables in MySQL"""
    
    with app.app_context():
        try:
            # List of tables to add description column to
            tables = [
                'tbl_activity_child',
                'tbl_publication_child', 
                'tbl_patent_child',
                'tbl_achievement_child'
            ]
            
            for table in tables:
                try:
                    # Check if column already exists
                    result = db.session.execute(text(f"""
                        SELECT COLUMN_NAME 
                        FROM INFORMATION_SCHEMA.COLUMNS 
                        WHERE TABLE_SCHEMA = 'frames_db' 
                        AND TABLE_NAME = '{table}' 
                        AND COLUMN_NAME = 'description'
                    """))
                    
                    if result.fetchone():
                        print(f"✓ Description column already exists in {table}")
                    else:
                        # Add description column
                        db.session.execute(text(f"ALTER TABLE {table} ADD COLUMN description TEXT"))
                        print(f"✓ Added description column to {table}")
                        
                except Exception as e:
                    print(f"✗ Error with {table}: {e}")
            
            # Commit all changes
            db.session.commit()
            print("\n✓ Database migration completed successfully!")
            
        except Exception as e:
            print(f"✗ Database error: {e}")
            db.session.rollback()

if __name__ == "__main__":
    print("Adding description columns to MySQL database...")
    add_description_columns()