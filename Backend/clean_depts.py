from app import app, db
from models import Department, Faculty, Login

def clean_and_check():
    with app.app_context():
        # 1. Remove Mathematics Department
        math_dept = Department.query.filter_by(dept_name="Mathematics").first()
        if math_dept:
            print(f"Found Mathematics department (ID: {math_dept.dept_id}). Cleaning up...")
            # Delete faculty entries first
            Faculty.query.filter_by(dept_id=math_dept.dept_id).delete()
            db.session.commit() # Commit faculty deletion
            
            # Now delete the department
            db.session.delete(math_dept)
            db.session.commit()
            print("Successfully removed Mathematics department.")
        else:
            print("Mathematics department not found.")

        # 2. List remaining departments
        depts = Department.query.all()
        print(f"TOTAL_DEPTS:{len(depts)}")
        for d in depts:
            print(f"DEPT_INFO:{d.dept_id}:{d.dept_name}")

if __name__ == "__main__":
    clean_and_check()
