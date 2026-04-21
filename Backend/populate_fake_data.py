


import requests
import datetime
import random
from app import app
from models import db, Faculty, Profile, Department, ActivityMaster, ActivityChild, PublicationChild, PatentChild, AchievementChild, ActivityType, PortfolioModel

# Helper to get activity type ID
def get_type_id(category, name):
    t = ActivityType.query.filter_by(activity_type_category=category).filter(ActivityType.activity_type_name.like(f"%{name}%")).first()
    if not t:
        t = ActivityType.query.filter_by(activity_type_category=category).first()
    return t.activity_type_id if t else 1

def generate_bio(name, dept_name, designation, gender):
    universities = ["Christ (Deemed to be University)", "SRM Institute of Science and Technology", "Bharata Mata College", "Symbiosis International", "Amity University"]
    prev_colleges = ["St. Xavier's College", "Loyola College", "Madras Christian College", "Fergusson College", "Mount Carmel College"]
    locations = ["Bengaluru", "Pune Lavasa Campus", "Tamil Nadu", "Delhi", "Mumbai", "Kochi"]
    
    current_uni = random.choice(universities)
    prev_college = random.choice(prev_colleges)
    current_loc = random.choice(locations)
    masters_uni = random.choice(universities)
    doc_uni = random.choice(universities)
    
    is_male = gender == "Male"
    pronoun_subject = "He" if is_male else "She"
    pronoun_possessive = "His" if is_male else "Her"
    pronoun_subject_lower = "he" if is_male else "she"
    pronoun_possessive_lower = "his" if is_male else "her"

    bio = f"{name} is currently working as a {designation} at {current_uni} {current_loc}. "
    bio += f"{pronoun_subject} has previously worked with {prev_college} as a {designation}. "
    bio += f"{pronoun_subject} has a Masters Degree in {dept_name} from {masters_uni}. "
    bio += f"{pronoun_subject} is currently pursuing {pronoun_possessive_lower} Doctoral Studies in {dept_name} from {doc_uni}."
    
    return bio

def generate_research_interest(dept_name):
    interests = {
        "Computer Science": ["Artificial Intelligence", "Machine Learning", "Data Analytics", "Cloud Computing", "Cyber Security", "Internet of Things", "Blockchain Technology"],
        "Commerce": ["Financial Markets", "Corporate Governance", "Behavioral Finance", "International Trade", "Sustainable Finance", "Audit & Assurance"],
        "Management": ["Leadership Strategies", "Consumer Behavior", "Digital Marketing", "Supply Chain Management", "Strategic Human Resources", "Entrepreneurship"],
        "Physical Education": ["Sports Psychology", "Exercise Physiology", "Sports Management", "Athletic Training", "Kinesiology", "Biomechanics", "Sports Nutrition"],
        "English": ["Modern Literature", "Linguistics", "Cultural Studies", "Post-colonial Theory", "Gender & Identity", "Digital Humanities", "Comparative Literature"],
        "Economics": ["Microeconomics", "Development Economics", "Econometrics", "Environmental Economics", "Public Policy", "Macroeconomic Modeling"],
        "Science": ["Mathematical Modeling", "Statistical Analysis", "Quantum Computing", "Computational Biology", "Network Science"]
    }
    
    for key, vals in interests.items():
        if key.lower() in dept_name.lower():
            return ", ".join(random.sample(vals, min(len(vals), 4)))
            
    return f"Advanced topics in {dept_name}, Pedagogical Innovations, Sustainable Development"

def add_fake_publication(faculty_id, dept_name):
    # Check if already has publications
    existing = ActivityMaster.query.filter_by(faculty_id=faculty_id).first()
    if existing: return
    
    topics = [
        f"A Comprehensive Study on {dept_name} in the Modern Era",
        f"Impact of Digital Transformation on {dept_name}",
        f"Trends and Future Prospects in {dept_name}",
        f"Empirical Analysis of {dept_name} Practices in India",
        f"Sustainable Innovations in the field of {dept_name}"
    ]
    
    t_id = get_type_id("Publication", "Journal")
    
    master = ActivityMaster(
        faculty_id=faculty_id,
        activity_type_id=t_id,
        title=random.choice(topics),
        year=random.randint(2021, 2025)
    )
    db.session.add(master)
    db.session.flush()
    
    child = PublicationChild(
        activity_master_id=master.activity_master_id,
        journal_or_conference=f"International Journal of Applied {dept_name}",
        issn_isbn=f"{random.randint(1000,9999)}-{random.randint(1000,9999)}",
        authors="Self, Co-Author",
        publication_url="http://example.com/publication/view"
    )
    db.session.add(child)
    print(f"  -> Added Publication for Faculty ID {faculty_id}")

# Main Execution
with app.app_context():
    faculties = Faculty.query.all()
    print(f"Processing {len(faculties)} faculty members...")
    
    # Track depts to ensure 1-2 per dept get publications
    dept_pub_count = {}
    
    for f in faculties:
        dept = Department.query.get(f.dept_id)
        dept_name = dept.dept_name if dept else "General Studies"
        
        if dept_name not in dept_pub_count:
            dept_pub_count[dept_name] = 0
            
        # 1. Update Profile (Mandatory for everyone)
        profile = Profile.query.filter_by(faculty_id=f.faculty_id).first()
        if not profile:
            profile = Profile(faculty_id=f.faculty_id)
            db.session.add(profile)
        
        if not f.gender:
            f.gender = random.choice(["Male", "Female"])
            
        profile.bio = generate_bio(f.name, dept_name, f.designation, f.gender)
        profile.research_interest = generate_research_interest(dept_name)
        
        # 2. Add Fake Publication (1-2 per department)
        if dept_pub_count[dept_name] < 2:
            # High probability (80%) to add if we haven't reached 2 yet for this dept
            if random.random() < 0.8:
                add_fake_publication(f.faculty_id, dept_name)
                dept_pub_count[dept_name] += 1
            
        db.session.commit()
    
    print("Database updated. Triggering Portfolio Generation...")

    import requests
    base_url = "http://localhost:5000"
    
    success_count = 0
    for f in faculties:
        try:
            res = requests.post(f"{base_url}/api/portfolio/generate/{f.faculty_id}")
            if res.status_code == 201:
                success_count += 1
        except Exception as e:
            print(f"  Error generating for {f.name}: {str(e)}")
            
    print(f"Successfully generated/updated {success_count} portfolios.")


