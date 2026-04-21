
import requests
from app import app
from models import Faculty

with app.app_context():
    faculties = Faculty.query.all()
    print(f"Regenerating portfolios for {len(faculties)} faculty members...")
    
    base_url = "http://localhost:5000"
    success = 0
    for f in faculties:
        try:
            res = requests.post(f"{base_url}/api/portfolio/generate/{f.faculty_id}")
            if res.status_code == 201:
                success += 1
                # print(f"  Generated for {f.name}")
            else:
                print(f"  Failed for {f.name}: {res.text}")
        except Exception as e:
            print(f"  Error for {f.name}: {str(e)}")
            
    print(f"Total Success: {success}")
