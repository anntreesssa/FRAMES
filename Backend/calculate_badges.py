
import datetime
import math
from app import app
from models import db, Faculty, PublicationChild, ActivityChild, PatentChild, AchievementChild, Badge, ActivityMaster, Department

def calculate_and_assign_badges():
    with app.app_context():
        # Clear only system-generated badges for the current year
        current_year = datetime.datetime.now().year
        db.session.query(Badge).filter_by(badge_year=current_year, is_manual=False).delete()
        
        faculties = Faculty.query.all()
        faculty_ids = [f.faculty_id for f in faculties]
        
        # Helper to get counts
        def get_pub_count(fid):
            return db.session.query(PublicationChild).join(ActivityMaster).filter(ActivityMaster.faculty_id == fid).count()
        def get_act_count(fid):
            return db.session.query(ActivityChild).join(ActivityMaster).filter(ActivityMaster.faculty_id == fid).count()
        def get_pat_count(fid):
            return db.session.query(PatentChild).join(ActivityMaster).filter(ActivityMaster.faculty_id == fid).count()
        def get_ach_count(fid):
            return db.session.query(AchievementChild).join(ActivityMaster).filter(ActivityMaster.faculty_id == fid).count()

        # 1. Top Publisher (Most Publications)
        pub_counts = {fid: get_pub_count(fid) for fid in faculty_ids}
        max_pubs = max(pub_counts.values()) if pub_counts and any(pub_counts.values()) else 0
        if max_pubs > 0:
            top_publishers = [fid for fid, count in pub_counts.items() if count == max_pubs]
            for fid in top_publishers:
                badge = Badge(faculty_id=fid, badge_type="Top Publisher", badge_year=current_year, badge_value=max_pubs, remarks=f"Highest publications record: {max_pubs}")
                db.session.add(badge)

        # 2. Most Active Faculty (Most Activities)
        act_counts = {fid: get_act_count(fid) for fid in faculty_ids}
        max_acts = max(act_counts.values()) if act_counts and any(act_counts.values()) else 0
        if max_acts > 0:
            most_active = [fid for fid, count in act_counts.items() if count == max_acts]
            for fid in most_active:
                badge = Badge(faculty_id=fid, badge_type="Most Active Faculty", badge_year=current_year, badge_value=max_acts, remarks=f"Highest activity record: {max_acts}")
                db.session.add(badge)

        # 3. Innovation Leader (Most Patents)
        pat_counts = {fid: get_pat_count(fid) for fid in faculty_ids}
        max_pats = max(pat_counts.values()) if pat_counts and any(pat_counts.values()) else 0
        if max_pats > 0:
            innovation_leaders = [fid for fid, count in pat_counts.items() if count == max_pats]
            for fid in innovation_leaders:
                badge = Badge(faculty_id=fid, badge_type="Innovation Leader", badge_year=current_year, badge_value=max_pats, remarks=f"Notable contributions in patents: {max_pats}")
                db.session.add(badge)

        # 4. Department Top Performer (Highest combined within dept)
        departments = Department.query.all()
        for dept in departments:
            dept_faculties = Faculty.query.filter_by(dept_id=dept.dept_id).all()
            if not dept_faculties: continue
            
            dept_scores = {}
            for f in dept_faculties:
                score = pub_counts.get(f.faculty_id, 0) + act_counts.get(f.faculty_id, 0) + pat_counts.get(f.faculty_id, 0) + get_ach_count(f.faculty_id)
                if score > 0: dept_scores[f.faculty_id] = score
            
            if dept_scores:
                max_dept_score = max(dept_scores.values())
                top_dept_performers = [fid for fid, score in dept_scores.items() if score == max_dept_score]
                for fid in top_dept_performers:
                    badge = Badge(faculty_id=fid, badge_type="Department Top Performer", badge_year=current_year, badge_value=max_dept_score, remarks=f"Top contributor in {dept.dept_name}")
                    db.session.add(badge)

        # 5. Consistent Performer (At least one contribution in multiple categories)
        for fid in faculty_ids:
            categories_contributed = 0
            if pub_counts.get(fid, 0) > 0: categories_contributed += 1
            if act_counts.get(fid, 0) > 0: categories_contributed += 1
            if pat_counts.get(fid, 0) > 0: categories_contributed += 1
            if get_ach_count(fid) > 0: categories_contributed += 1
            
            if categories_contributed >= 3:
                badge = Badge(faculty_id=fid, badge_type="Consistent Performer", badge_year=current_year, badge_value=categories_contributed, remarks="Consistent contributions across multiple academic domains.")
                db.session.add(badge)

        # 6. Research Star (High combined Publications and Patents)
        research_scores = {fid: (pub_counts.get(fid, 0)*2 + pat_counts.get(fid, 0)*3) for fid in faculty_ids}
        max_research = max(research_scores.values()) if research_scores and any(research_scores.values()) else 0
        if max_research > 5: # Threshold for "Star"
            stars = [fid for fid, score in research_scores.items() if score == max_research]
            for fid in stars:
                badge = Badge(faculty_id=fid, badge_type="Research Star", badge_year=current_year, badge_value=max_research, remarks="Outstanding research and innovation performance.")
                db.session.add(badge)

        db.session.commit()
        print("Badges calculated and assigned successfully.")

if __name__ == "__main__":
    calculate_and_assign_badges()
