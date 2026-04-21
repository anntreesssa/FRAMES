from app import app, db
from sqlalchemy import inspect
import json

def get_db_info():
    with app.app_context():
        inspector = inspect(db.engine)
        tables = inspector.get_table_names()
        info = {}
        for table in tables:
            columns = [c['name'] for c in inspector.get_columns(table)]
            # Get count
            try:
                res = db.session.execute(f"SELECT COUNT(*) FROM {table}")
                count = res.scalar()
            except:
                count = "Error"
            info[table] = {"columns": columns, "count": count}
        
        with open("db_info.json", "w") as f:
            json.dump(info, f, indent=4)

if __name__ == "__main__":
    get_db_info()
