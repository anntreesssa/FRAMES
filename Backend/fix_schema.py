from app import app, db
from sqlalchemy import text

def fix_schema():
    with app.app_context():
        # 1. Remove old tables if they exist
        try:
            db.session.execute(text("DROP TABLE IF EXISTS tbl_activity"))
            db.session.execute(text("DROP TABLE IF EXISTS tbl_publication"))
            print("Dropped tbl_activity and tbl_publication (if they existed)")
        except Exception as e:
            print(f"Error dropping tables: {e}")

        # 2. Rename columns
        # Note: In MySQL, we use ALTER TABLE ... CHANGE COLUMN ...
        # Or RENAME COLUMN in newer versions (8.0+). 
        # To be safe across versions, let's try RENAME COLUMN first, then CHANGE.
        
        operations = [
            ("tbl_activity_master", "master_id", "activity_master_id", "INT AUTO_INCREMENT PRIMARY KEY"),
            ("tbl_activity_child", "child_id", "activity_child_id", "INT AUTO_INCREMENT PRIMARY KEY"),
            ("tbl_publication_child", "child_id", "publication_child_id", "INT AUTO_INCREMENT PRIMARY KEY"),
            ("tbl_patent_child", "child_id", "patent_child_id", "INT AUTO_INCREMENT PRIMARY KEY")
        ]

        for table, old, new, col_type in operations:
            try:
                # Try RENAME COLUMN (MySQL 8.0+)
                db.session.execute(text(f"ALTER TABLE {table} RENAME COLUMN {old} TO {new}"))
                print(f"Renamed {old} to {new} in {table}")
            except Exception as e1:
                try:
                    # Fallback for older MySQL: CHANGE COLUMN
                    db.session.execute(text(f"ALTER TABLE {table} CHANGE COLUMN {old} {new} {col_type}"))
                    print(f"Changed {old} to {new} in {table} (using CHANGE)")
                except Exception as e2:
                    print(f"Could not rename {old} in {table}: {e2}")

        # Also need to update foreign keys if the column name changed in the master table
        # But wait, if we rename activity_master_id in ActivityMaster, 
        # the children's FK columns (which were likely named 'master_id') might also need renaming.
        
        fk_renames = [
            ("tbl_activity_child", "master_id", "activity_master_id", "INT"),
            ("tbl_publication_child", "master_id", "activity_master_id", "INT"),
            ("tbl_patent_child", "master_id", "activity_master_id", "INT")
        ]
        
        for table, old, new, col_type in fk_renames:
            try:
                db.session.execute(text(f"ALTER TABLE {table} RENAME COLUMN {old} TO {new}"))
                print(f"Renamed FK {old} to {new} in {table}")
            except Exception as e1:
                try:
                    db.session.execute(text(f"ALTER TABLE {table} CHANGE COLUMN {old} {new} {col_type}"))
                    print(f"Changed FK {old} to {new} in {table}")
                except Exception as e2:
                    print(f"Could not rename FK {old} in {table}: {e2}")
        
        db.session.commit()
        print("Schema update complete.")

if __name__ == "__main__":
    fix_schema()
