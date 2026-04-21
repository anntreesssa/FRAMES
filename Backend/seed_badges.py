
import datetime
import random
from app import app
from models import db, Badge, BadgeCategory, Faculty, Department, ActivityMaster, PublicationChild, ActivityChild, PatentChild

def seed_badges():
    with app.app_context():
        print("Clearing existing badges and categories...")
        db.session.query(Badge).delete()
        db.session.query(BadgeCategory).delete()
        db.session.commit()

        categories = [
            {"name": "Top Publisher", "desc": "Highest number of publications."},
            {"name": "Most Active Faculty", "desc": "Maximum academic activity participation."},
            {"name": "Innovation Leader", "desc": "Notable contributions in patents and innovation."},
            {"name": "Department Top Performer", "desc": "Highest contributor within the department."},
            {"name": "Consistent Performer", "desc": "Faculty with consistent academic contributions."},
            {"name": "Research Star", "desc": "Outstanding research and publication performance."}
        ]

        print("Adding new badge categories...")
        for cat in categories:
            new_cat = BadgeCategory(category_name=cat["name"], description=cat["desc"])
            db.session.add(new_cat)
        db.session.commit()

        faculties = Faculty.query.all()
        if not faculties:
            print("No faculty found to assign badges.")
            return

        current_year = datetime.datetime.now().year
        
        print("Assigning fake badges...")
        
        # 1. Top Publisher
        top_publisher_faculty = random.choice(faculties)
        db.session.add(Badge(
            faculty_id=top_publisher_faculty.faculty_id,
            badge_type="Top Publisher",
            badge_year=current_year,
            badge_value=random.randint(5, 15),
            remarks="Highest number of publications this year."
        ))

        # 2. Most Active Faculty
        most_active_faculty = random.choice(faculties)
        db.session.add(Badge(
            faculty_id=most_active_faculty.faculty_id,
            badge_type="Most Active Faculty",
            badge_year=current_year,
            badge_value=random.randint(10, 20),
            remarks="Maximum participation in academic activities."
        ))

        # 3. Innovation Leader
        innovation_leader = random.choice(faculties)
        db.session.add(Badge(
            faculty_id=innovation_leader.faculty_id,
            badge_type="Innovation Leader",
            badge_year=current_year,
            badge_value=random.randint(3, 8),
            remarks="Notable contributions in patents and innovation."
        ))

        # 4. Department Top Performer
        depts = Department.query.all()
        for d in depts:
            dept_faculties = Faculty.query.filter_by(dept_id=d.dept_id).all()
            if dept_faculties:
                top_dept = random.choice(dept_faculties)
                db.session.add(Badge(
                    faculty_id=top_dept.faculty_id,
                    badge_type="Department Top Performer",
                    badge_year=current_year,
                    badge_value=random.randint(80, 100),
                    remarks=f"Highest performer in the {d.dept_name} department."
                ))

        # 5. Consistent Performer
        consistent_faculty = random.choice(faculties)
        db.session.add(Badge(
            faculty_id=consistent_faculty.faculty_id,
            badge_type="Consistent Performer",
            badge_year=current_year,
            badge_value=1,
            remarks="Maintained consistent academic contributions throughout the year."
        ))

        # 6. Research Star
        research_star = random.choice(faculties)
        db.session.add(Badge(
            faculty_id=research_star.faculty_id,
            badge_type="Research Star",
            badge_year=current_year,
            badge_value=random.randint(90, 100),
            remarks="Outstanding research and publication performance across multiple domains."
        ))

        db.session.commit()
        print("Badges seeded successfully.")

if __name__ == "__main__":
    seed_badges()
