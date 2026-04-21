from app import app, db
from models import Department, Faculty
from datetime import datetime
import random

def populate_existing():
    with app.app_context():
        # Get all existing departments
        departments = Department.query.all()
        if not departments:
            print("No departments found in the database. Please add them via Admin Dashboard first.")
            return

        print(f"Found {len(departments)} departments. Populating faculty...")

        # Faculty Data Templates
        first_names = ["James", "Mary", "Robert", "Patricia", "John", "Jennifer", "Michael", "Linda", "David", "Elizabeth", "William", "Barbara", "Richard", "Susan", "Joseph", "Jessica", "Thomas", "Sarah", "Charles", "Karen"]
        last_names = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin"]
        qualifications = ["Ph.D", "M.Tech", "MBA", "M.Phil", "M.Sc", "M.Com", "UGC NET"]

        designations = ["Head of Department", "Professor", "Assistant Professor", "Assistant Professor"]

        faculty_count = 0
        for dept in departments:
            print(f"Checking department: {dept.dept_name}...")
            for desig in designations:
                # Check for existing HOD
                if desig == "Head of Department":
                    existing_hod = Faculty.query.filter_by(dept_id=dept.dept_id, designation="Head of Department").first()
                    if existing_hod:
                        print(f"  - Skipped HOD for {dept.dept_name} (already exists: {existing_hod.name})")
                        continue

                fname = random.choice(first_names)
                lname = random.choice(last_names)
                full_name = f"Dr. {fname} {lname}" if desig in ["Head of Department", "Professor"] else f"{fname} {lname}"
                
                # Create a unique email
                email = f"{fname.lower()}.{lname.lower()}{random.randint(10,999)}@college.edu"
                while Faculty.query.filter_by(college_mail=email).first():
                    email = f"{fname.lower()}.{lname.lower()}{random.randint(1000,9999)}@college.edu"

                new_faculty = Faculty(
                    name=full_name,
                    qualification=random.choice(qualifications),
                    designation=desig,
                    dept_id=dept.dept_id,
                    experience=random.randint(2, 25),
                    college_mail=email,
                    status="Active",
                    join_date=datetime(random.randint(2010, 2023), random.randint(1, 12), random.randint(1, 28)).date()
                )
                db.session.add(new_faculty)
                faculty_count += 1
        
        db.session.commit()
        print(f"Success: Added {faculty_count} new faculty entries into existing departments.")

if __name__ == "__main__":
    populate_existing()
