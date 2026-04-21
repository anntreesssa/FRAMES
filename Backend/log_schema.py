from app import app, db
from sqlalchemy import inspect

def log_schema():
    with app.app_context():
        inspector = inspect(db.engine)
        tables = inspector.get_table_names()
        with open("schema_log.txt", "w") as f:
            f.write(f"Tables: {tables}\n\n")
            for table in tables:
                columns = [c['name'] for c in inspector.get_columns(table)]
                f.write(f"Table: {table}\n")
                f.write(f"Columns: {columns}\n\n")

if __name__ == "__main__":
    log_schema()
