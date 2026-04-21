#!/usr/bin/env python3
"""
Force create all tables from models
"""

from app import app
from models import db, ActivityMaster, ActivityChild, PublicationChild, PatentChild, AchievementChild, ActivityType

def force_create_tables():
    """Force create all tables"""
    with app.app_context():
        # Drop and recreate specific tables
        try:
            print("Creating tables...")
            
            # Create all tables
            db.create_all()
            
            print("✓ All tables created successfully!")
            
            # Check if tables were created
            from sqlalchemy import inspect
            inspector = inspect(db.engine)
            tables = inspector.get_table_names()
            
            print(f"\nTables in database ({len(tables)}):")
            for table in sorted(tables):
                print(f"  - {table}")
                
            # Check specific tables
            required_tables = [
                'tbl_activity_master', 'tbl_activity_child', 
                'tbl_publication_child', 'tbl_patent_child', 
                'tbl_achievement_child', 'tbl_activity_type'
            ]
            
            print(f"\nChecking required tables:")
            for table in required_tables:
                if table in tables:
                    print(f"  ✓ {table}")
                else:
                    print(f"  ✗ {table} missing")
                    
        except Exception as e:
            print(f"Error: {e}")

if __name__ == "__main__":
    force_create_tables()