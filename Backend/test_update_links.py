from app import db, app
from models import PublicationChild, Faculty

with app.app_context():
    # Find 3 publication children
    pubs = PublicationChild.query.filter(PublicationChild.publication_url.like('%example.com%')).limit(3).all()
    if not pubs:
        # Just grab any 3
        pubs = PublicationChild.query.limit(3).all()
    
    real_links = [
        "https://arxiv.org/abs/1706.03762",
        "https://www.nature.com/articles/s41586-020-2649-2",
        "https://science.sciencemag.org/content/370/6517/eaay2820"
    ]
    
    results = []
    for i, pub in enumerate(pubs):
        pub.publication_url = real_links[i % len(real_links)]
        # Get faculty name
        faculty = Faculty.query.get(pub.master.faculty_id)
        results.append(f"Faculty: {faculty.name}, Title: {pub.master.title}, Link: {pub.publication_url}")
    
    db.session.commit()
    print("Updated the following:")
    for r in results:
        print(r)
