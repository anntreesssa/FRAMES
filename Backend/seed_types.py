from app import app, db
from models import ActivityType

def seed_contribution_types():
    with app.app_context():
        # Define initial contribution categories and names
        initial_types = [
            # Activity
            ("Activity", "FDP"),
            ("Activity", "Seminar"),
            ("Activity", "Workshop"),
            ("Activity", "Conference"),
            ("Activity", "Paper Presentation"),
            # Publication
            ("Publication", "Book Chapter"),
            ("Publication", "Article"),
            ("Publication", "Paper"),
            # Patent
            ("Patent", "Patent"),
            ("Patent", "Trademark")
        ]
        
        added_count = 0
        for category, name in initial_types:
            # Check if it already exists
            existing = ActivityType.query.filter_by(
                activity_type_category=category, 
                activity_type_name=name
            ).first()
            
            if not existing:
                new_type = ActivityType(
                    activity_type_category=category,
                    activity_type_name=name
                )
                db.session.add(new_type)
                added_count += 1
        
        db.session.commit()
        print(f"Successfully seeded {added_count} new contribution types.")

if __name__ == "__main__":
    seed_contribution_types()
