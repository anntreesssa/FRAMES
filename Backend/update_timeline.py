
from app import app, db, Timeline

with app.app_context():
    # Update all timeline entries that are currently 'Pending' to 'Approved'
    updated = Timeline.query.filter_by(approval_status='Pending').update({Timeline.approval_status: 'Approved'})
    db.session.commit()
    print(f"Updated {updated} timeline entries to Approved.")
