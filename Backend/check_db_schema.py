from app import app, db
from sqlalchemy import text

def check_db():
    with app.app_context():
        try:
            res = db.session.execute(text("DESCRIBE tbl_timeline")).fetchall()
            for r in res:
                print(r[0]) # print only column names
        except Exception as e:
            print(f"Error: {e}")

if __name__ == "__main__":
    check_db()
