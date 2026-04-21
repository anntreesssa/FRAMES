from app import app, db
from sqlalchemy import text

def fix_schema_literal():
    with app.app_context():
        # 1. Rename columns in DB to match literal request
        # Renaming activity_child_id to acitivity_child_id
        # Renaming publication_child_id to publication_child__id
        
        ops = [
            ("tbl_activity_child", "activity_child_id", "acitivity_child_id", "INT AUTO_INCREMENT PRIMARY KEY"),
            ("tbl_publication_child", "publication_child_id", "publication_child__id", "INT AUTO_INCREMENT PRIMARY KEY")
        ]
        
        for table, old, new, col_type in ops:
            try:
                db.session.execute(text(f"ALTER TABLE {table} RENAME COLUMN {old} TO {new}"))
                print(f"Renamed {old} to {new} in {table}")
            except Exception as e1:
                try:
                    db.session.execute(text(f"ALTER TABLE {table} CHANGE COLUMN {old} {new} {col_type}"))
                    print(f"Changed {old} to {new} in {table}")
                except Exception as e2:
                    print(f"Error renaming {old} in {table}: {e2}")
        
        db.session.commit()

if __name__ == "__main__":
    fix_schema_literal()
