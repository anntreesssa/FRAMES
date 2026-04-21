from app import app
from models import Badge, Faculty

with app.app_context():
    print("Badges for Dr. Ram Murali:")
    f = Faculty.query.filter(Faculty.name.like('%Ram%Murali%')).first()
    if f:
        badges = Badge.query.filter_by(faculty_id=f.faculty_id).all()
        for b in badges:
            print(f"Type: {b.badge_type}, Year: {b.badge_year}, Value: {b.badge_value}, Manual: {b.is_manual}")
    else:
        print("Ram Murali not found")
