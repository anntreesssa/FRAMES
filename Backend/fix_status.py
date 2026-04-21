
from app import app, db, Timeline

with app.app_context():
    # Update all timeline entries that are currently 'Pending' OR NULL to 'Approved'
    updated = Timeline.query.filter((Timeline.approval_status == 'Pending') | (Timeline.approval_status == None)).update({Timeline.approval_status: 'Approved'}, synchronize_session=False)
    db.session.commit()
    print(f"Updated {updated} timeline entries to Approved.")
