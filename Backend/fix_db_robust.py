from app import app, db
from sqlalchemy import text, inspect

def fix_db():
    with app.app_context():
        inspector = inspect(db.engine)
        tables = inspector.get_table_names()
        
        if 'tbl_activity_child' in tables:
            columns = [c['name'] for c in inspector.get_columns('tbl_activity_child')]
            if 'acitivity_child_id' in columns:
                print("Fixing typo in tbl_activity_child column name...")
                db.session.execute(text('ALTER TABLE tbl_activity_child CHANGE COLUMN acitivity_child_id activity_child_id INT AUTO_INCREMENT;'))
                db.session.commit()
                print("Fixed activity_child_id typo.")
        
        if 'tbl_publication_child' in tables:
            # Check if there was any issue with the double underscore one
            columns = [c['name'] for c in inspector.get_columns('tbl_publication_child')]
            print(f"Publication columns: {columns}")
        
        print("\nFinal counts:")
        from models import Department, Faculty, ActivityChild, PublicationChild
        print(f"Departments: {Department.query.count()}")
        print(f"Faculty: {Faculty.query.count()}")
        print(f"Activities: {ActivityChild.query.count()}")
        print(f"Publications: {PublicationChild.query.count()}")

if __name__ == "__main__":
    fix_db()
