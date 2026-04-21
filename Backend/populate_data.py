from app import app, db
from models import Department, Faculty
from datetime import datetime
import random

def populate():
    with app.app_context():
        # 1. Define Departments
        dept_names = [
            "Computer Science", 
            "Commerce", 
            "Management", 
            "Psychology", 
            "English", 
            "Mathematics"
        ]
        
        departments = []
        for name in dept_names:
            dept = Department.query.filter_by(dept_name=name).first()
            if not dept:
                dept = Department(dept_name=name)
                db.session.add(dept)
                db.session.flush() # To get the ID
            departments.append(dept)
        
        db.session.commit()
        print(f"Ensured {len(departments)} departments exist.")

        # 2. Define Faculty Data Templates
        first_names = ["James", "Mary", "Robert", "Patricia", "John", "Jennifer", "Michael", "Linda", "David", "Elizabeth", "William", "Barbara", "Richard", "Susan", "Joseph", "Jessica", "Thomas", "Sarah", "Charles", "Karen"]
        last_names = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin"]
        qualifications = ["Ph.D", "M.Tech", "MBA", "M.Phil", "M.Sc", "M.Com", "UGC NET"]

        designations = ["Head of Department", "Professor", "Assistant Professor", "Assistant Professor"] # 2 APs per dept

        faculty_count = 0
        for dept in departments:
            # For each department, add the 4 designations
            for desig in designations:
                # Check if HOD already exists for this dept to avoid validation error if user runs script twice
                if desig == "Head of Department":
                    existing_hod = Faculty.query.filter_by(dept_id=dept.dept_id, designation="Head of Department").first()
                    if existing_hod:
                        continue

                fname = random.choice(first_names)
                lname = random.choice(last_names)
                full_name = f"Dr. {fname} {lname}" if desig in ["Head of Department", "Professor"] else f"{fname} {lname}"
                
                email = f"{fname.lower()}.{lname.lower()}{random.randint(10,99)}@{dept.dept_name.lower().replace(' ', '')}.edu"
                
                # Check if email exists
                if Faculty.query.filter_by(college_mail=email).first():
                    email = f"{fname.lower()}.{lname.lower()}{random.randint(100,999)}@college.edu"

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
        print(f"Added {faculty_count} new faculty entries across departments.")

if __name__ == "__main__":
    populate()
