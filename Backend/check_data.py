
from app import app
from models import db, Faculty, ActivityMaster, ActivityChild, PublicationChild, PatentChild

def summarize_to_file(f, faculty_id, name):
    acts = ActivityMaster.query.filter_by(faculty_id=faculty_id).all()
    activities = [a for a in acts if a.activity_type_id in [1,2,3,4,5]]
    pubs = [a for a in acts if a.activity_type_id in [6,7,8]]
    patents = [a for a in acts if a.activity_type_id in [9,10]]
    f.write(f"\n=== {name} (ID={faculty_id}) ===\n")
    f.write(f"  Activities ({len(activities)}):\n")
    for a in activities:
        f.write(f"    [{a.approval_status}] {a.title} ({a.year})\n")
    f.write(f"  Publications ({len(pubs)}):\n")
    for p in pubs:
        f.write(f"    [{p.approval_status}] {p.title} ({p.year})\n")
    f.write(f"  Patents ({len(patents)}):\n")
    for p in patents:
        f.write(f"    [{p.approval_status}] {p.title} ({p.year})\n")

with app.app_context():
    with open("data_summary.txt", "w") as f:
        targets = [
            (3, "Dr. Ram Murali"),
            (1, "Dr. Anna Joseph"),
            (4, "Ram Kumar"),
            (36, "Karen Jackson"),
            (8, "Alice Brown"),
            (28, "Barbara Thomas"),
            (6, "John Doe"),
            (11, "Diana Prince")
        ]
        for fid, name in targets:
            summarize_to_file(f, fid, name)
    print("Summary written to data_summary.txt")
