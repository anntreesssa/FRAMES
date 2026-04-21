
import datetime
import random
from app import app
from models import db, Faculty, ActivityMaster, ActivityChild, PublicationChild, PatentChild, ActivityType

def add_activity(faculty_id, type_id, title, year, organizer, venue):
    master = ActivityMaster(
        faculty_id=faculty_id,
        activity_type_id=type_id,
        title=title,
        year=year,
        approval_status="Approved"
    )
    db.session.add(master)
    db.session.flush()
    child = ActivityChild(
        activity_master_id=master.activity_master_id,
        organizer=organizer,
        venue=venue,
        duration="3 Days",
        description=f"Participated in {title} at {venue}."
    )
    db.session.add(child)

def add_publication(faculty_id, type_id, title, year, journal, authors):
    master = ActivityMaster(
        faculty_id=faculty_id,
        activity_type_id=type_id,
        title=title,
        year=year,
        approval_status="Approved"
    )
    db.session.add(master)
    db.session.flush()
    child = PublicationChild(
        activity_master_id=master.activity_master_id,
        journal_or_conference=journal,
        issn_isbn=f"{random.randint(1000,9999)}-{random.randint(1000,9999)}",
        authors=authors,
        publication_url="https://doi.org/10.1234/example",
        description=f"Published {title} in {journal}."
    )
    db.session.add(child)

def add_patent(faculty_id, type_id, title, year, patent_no, status):
    master = ActivityMaster(
        faculty_id=faculty_id,
        activity_type_id=type_id,
        title=title,
        year=year,
        approval_status="Approved"
    )
    db.session.add(master)
    db.session.flush()
    child = PatentChild(
        activity_master_id=master.activity_master_id,
        patent_no=patent_no,
        status=status,
        application_date=datetime.date(year, 1, 1),
        description=f"Patent {title} ({status}) with number {patent_no}."
    )
    db.session.add(child)

def populate():
    with app.app_context():
        # IDs from check_data.py
        # Ram Murali: 3
        # Anna Joseph: 1
        # Activity Types: Activity(1-5), Publication(6-8), Patent(9,10)
        
        targets = [
            {"id": 3, "name": "Ram Murali"},
            {"id": 1, "name": "Anna Joseph"}
        ]
        
        for t in targets:
            print(f"Adding data for {t['name']}...")
            # 2 Activities
            add_activity(t['id'], 1, f"FDP on AI and Ethics by {t['name']}", 2024, "IIT Madras", "Chennai")
            add_activity(t['id'], 3, f"Workshop on Quantum Computing for {t['name']}", 2023, "IISc Bangalore", "Bangalore")
            
            # 2 Publications
            add_publication(t['id'], 8, f"Advanced Neural Networks - A Study by {t['name']}", 2024, "Nature Communications", f"{t['name']}, et al.")
            add_publication(t['id'], 8, f"Ethical AI Frameworks for {t['name']}", 2023, "IEEE Access", f"{t['name']}, John Doe")
            
            # 2 Patents
            add_patent(t['id'], 9, f"Smart Grid Management System by {t['name']}", 2024, f"PAT-{t['id']}-001", "Published")
            add_patent(t['id'], 9, f"AI-driven Traffic Control by {t['name']}", 2022, f"PAT-{t['id']}-002", "Granted")

        # Other faculties from some departments
        other_facs = [
            {"id": 4, "name": "Ram Kumar", "dept": "Animation"},
            {"id": 36, "name": "Karen Jackson", "dept": "Animation"},
            {"id": 8, "name": "Alice Brown", "dept": "English"},
            {"id": 28, "name": "Barbara Thomas", "dept": "English"},
            {"id": 6, "name": "John Doe", "dept": "Management"},
            {"id": 11, "name": "Diana Prince", "dept": "Management"}
        ]
        
        for f in other_facs:
            print(f"Adding data for {f['name']} ({f['dept']})...")
            # 1 Activity
            add_activity(f['id'], random.randint(1, 4), f"Professional Development in {f['dept']}", 2024, "State University", "Online")
            # 1 Publication
            add_publication(f['id'], 8, f"Trends in {f['dept']} - 2024", 2024, "International Research Journal", f"{f['name']}")
            # 1 Patent (for some)
            if f['id'] % 2 == 0:
                add_patent(f['id'], 9, f"Novel method for {f['dept']}", 2023, f"PAT-{f['id']}-X", "Published")
        
    db.session.commit()
    print("Data population complete. Regenerating portfolios...")
    
    import requests
    base_url = "http://localhost:5000"
    for f_id in [1, 3, 4, 36, 8, 28, 6, 11]:
        try:
            res = requests.post(f"{base_url}/api/portfolio/generate/{f_id}")
            if res.status_code == 201:
                print(f"  Generated portfolio for Faculty ID {f_id}")
        except Exception as e:
            print(f"  Error generating for ID {f_id}: {str(e)}")

if __name__ == "__main__":
    populate()

