from app import app, db
from sqlalchemy import text

with app.app_context():
    try:
        db.session.execute(text("ALTER TABLE tbl_activity_master ADD COLUMN is_active BOOLEAN DEFAULT 1"))
        db.session.commit()
        print("Column added successfully or already exists.")
    except Exception as e:
        print(f"Error: {e}")
