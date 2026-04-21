
from app import app, db, Timeline

with app.app_context():
    pending_count = Timeline.query.filter_by(approval_status='Pending').count()
    approved_count = Timeline.query.filter_by(approval_status='Approved').count()
    disapproved_count = Timeline.query.filter_by(approval_status='Disapproved').count()
    print(f"Pending: {pending_count}, Approved: {approved_count}, Disapproved: {disapproved_count}")
