import os
import sys
import random
from datetime import datetime

# Add the parent directory to the path so we can import models and app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import app, db
from models import Faculty, Profile, Timeline, PublicationChild, ActivityChild, PatentChild, AchievementChild, ActivityMaster

def update_bios_and_timeline():
    with app.app_context():
        print("Starting dynamic biography update and timeline seeding...")
        
        faculties = Faculty.query.all()
        if not faculties:
            print("No faculty found.")
            return

        for faculty in faculties:
            # 1. Fetch actual contribution counts
            pub_count = ActivityMaster.query.filter_by(faculty_id=faculty.faculty_id).join(PublicationChild).count()
            act_count = ActivityMaster.query.filter_by(faculty_id=faculty.faculty_id).join(ActivityChild).count()
            pat_count = ActivityMaster.query.filter_by(faculty_id=faculty.faculty_id).join(PatentChild).count()
            ach_count = ActivityMaster.query.filter_by(faculty_id=faculty.faculty_id).join(AchievementChild).count()
            
            # Generate years based on join date
            join_year = faculty.join_date.year
            prev_start = join_year - 7
            prev_end = join_year - 1
            masters_year = join_year - 12
            masters_start = join_year - 15
            phd_start = join_year + 1
            
            # 2. Update Profile Bio with dynamic stats
            profile = Profile.query.filter_by(faculty_id=faculty.faculty_id).first()
            if not profile:
                profile = Profile(faculty_id=faculty.faculty_id)
                db.session.add(profile)
            
            title = "Dr." if (faculty.qualification or "").lower() == "phd" else "Prof."
            
            contrib_narrative = []
            if pub_count > 0: contrib_narrative.append(f"{pub_count} research publications")
            if act_count > 0: contrib_narrative.append(f"{act_count} academic activities")
            if pat_count > 0: contrib_narrative.append(f"{pat_count} registered patents")
            if ach_count > 0: contrib_narrative.append(f"{ach_count} prestigious awards")
            
            narrative_str = ", ".join(contrib_narrative) if contrib_narrative else "numerous academic projects"
            
            new_bio = (
                f"{title} {faculty.name} joined Rajagiri College of Management and Applied Sciences "
                f"as a {faculty.designation} in {join_year}. With over {faculty.experience} years of expertise, "
                f"they have contributed to {narrative_str}. "
                f"Previously, they worked at institutions like Madras Christian College as an Assistant Professor "
                f"from {prev_start} to {prev_end}. Their academic journey includes a Masters Degree "
                f"from Bharata Mata College in {masters_year} (enrolled in {masters_start}). "
                f"Currently, they are focused on advanced research and doctoral studies at Bharata Mata College "
                f"(pursuing since {phd_start})."
            )
            profile.bio = new_bio
            print(f"Updated bio for {faculty.name} with {narrative_str}")

            # 3. Refresh Manual Timeline Entries
            Timeline.query.filter_by(faculty_id=faculty.faculty_id).delete()
            
            milestones = [
                {"year": masters_start, "title": "Academic Foundation", "desc": "Commenced Masters Journey at Bharata Mata College.", "cat": "Education"},
                {"year": masters_year, "title": "Masters Excellence", "desc": "Completed Post Graduation with distinction.", "cat": "Education"},
                {"year": prev_start, "title": "Professional Entry", "desc": "Started as Assistant Professor at Madras Christian College.", "cat": "Career"},
                {"year": phd_start, "title": "Research Pursuit", "desc": "Enrolled for Doctoral Research at Bharata Mata College.", "cat": "Education"}
            ]
            
            for m in milestones:
                entry = Timeline(
                    faculty_id=faculty.faculty_id,
                    year=m["year"],
                    event_title=m["title"],
                    description=m["desc"],
                    category=m["cat"]
                )
                db.session.add(entry)
                
        db.session.commit()
        print("Success: Dynamic biographies and timelines synchronized!")

if __name__ == "__main__":
    update_bios_and_timeline()
