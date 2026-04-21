from app import app, db
from sqlalchemy import text

with app.app_context():
    try:
        # Add is_active to tbl_badge_category
        try:
            db.session.execute(text("ALTER TABLE tbl_badge_category ADD COLUMN is_active BOOLEAN DEFAULT 1"))
            db.session.commit()
            print("is_active added to tbl_badge_category")
        except Exception as e:
            print(f"tbl_badge_category: {e}")

        # Add is_active to tbl_badge
        try:
            db.session.execute(text("ALTER TABLE tbl_badge ADD COLUMN is_active BOOLEAN DEFAULT 1"))
            db.session.commit()
            print("is_active added to tbl_badge")
        except Exception as e:
            print(f"tbl_badge: {e}")

    except Exception as e:
        print(f"Overall Error: {e}")
