
from app import app, db, Timeline, Faculty

with app.app_context():
    john = Faculty.query.filter_by(name='John Doe').first()
    if john:
        print(f"John Doe ID: {john.faculty_id}")
        entries = Timeline.query.filter_by(faculty_id=john.faculty_id).all()
        for e in entries:
            print(f"Event: {e.event_title}, Status: {e.approval_status}")
    else:
        print("John Doe not found.")
