from app import app, db
from sqlalchemy import text

def update_db():
    with app.app_context():
        try:
            # Check if the column exists first (MySQL specific)
            # tbl_timeline.deactivated_by_admin
            db.session.execute(text("ALTER TABLE tbl_timeline ADD COLUMN deactivated_by_admin BOOLEAN DEFAULT FALSE"))
            db.session.commit()
            print("Successfully added deactivated_by_admin column to tbl_timeline")
        except Exception as e:
            db.session.rollback()
            print(f"Error adding column: {e}")

if __name__ == "__main__":
    update_db()
