from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()


# ---------------- DEPARTMENT ----------------
class Department(db.Model):
    __tablename__ = "tbl_dept"

    dept_id = db.Column(db.Integer, primary_key=True)
    dept_name = db.Column(db.String(100), nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False, server_default='1')


# ---------------- LOGIN ----------------
class Login(db.Model):
    __tablename__ = "tbl_login"

    login_id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(120), nullable=False, unique=True)
    password = db.Column(db.String(255), nullable=False)
    login_type = db.Column(db.String(25), nullable=False)  # admin, faculty, student, etc.


# ---------------- FACULTY ----------------
class Faculty(db.Model):
    __tablename__ = "tbl_faculty"

    faculty_id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    qualification = db.Column(db.String(50), nullable=False)
    designation = db.Column(db.String(100), nullable=False)
    dept_id = db.Column(db.Integer, db.ForeignKey("tbl_dept.dept_id"))
    experience = db.Column(db.Integer)
    college_mail = db.Column(db.String(120), unique=True, nullable=False)
    status = db.Column(db.String(20), default="Active")
    gender = db.Column(db.String(10), nullable=True) # Male / Female
    join_date = db.Column(db.Date, nullable=False)

    # Relationship to Profile
    profile = db.relationship("Profile", backref="faculty", uselist=False, cascade="all, delete-orphan")


# ---------------- PROFILE ----------------
class Profile(db.Model):
    __tablename__ = "tbl_profile"

    profile_id = db.Column(db.Integer, primary_key=True)
    faculty_id = db.Column(db.Integer, db.ForeignKey("tbl_faculty.faculty_id"), nullable=False)
    bio = db.Column(db.Text, nullable=True)
    research_interest = db.Column(db.Text, nullable=True)
    profile_photo = db.Column(db.String(255), nullable=True)
    last_updated = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


# ---------------- ACTIVITY MASTER ----------------
class ActivityMaster(db.Model):
    __tablename__ = "tbl_activity_master"

    activity_master_id = db.Column(db.Integer, primary_key=True)
    faculty_id = db.Column(db.Integer, db.ForeignKey("tbl_faculty.faculty_id"), nullable=False)
    activity_type_id = db.Column(db.Integer, db.ForeignKey("tbl_activity_type.activity_type_id"), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    year = db.Column(db.Integer, nullable=False)
    approval_status = db.Column(db.String(20), default="Pending") # Pending, Approved, Disapproved
    admin_remark = db.Column(db.Text, nullable=True)
    is_active = db.Column(db.Boolean, default=True)
    activation_requested = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=db.func.now())

    # Relationships
    activity_details = db.relationship("ActivityChild", backref="master", uselist=False, cascade="all, delete-orphan")
    publication_details = db.relationship("PublicationChild", backref="master", uselist=False, cascade="all, delete-orphan")
    patent_details = db.relationship("PatentChild", backref="master", uselist=False, cascade="all, delete-orphan")
    achievement_details = db.relationship("AchievementChild", backref="master", uselist=False, cascade="all, delete-orphan")
    qr_details = db.relationship("FacultyQR", backref="master", uselist=False, cascade="all, delete-orphan")


# ---------------- ACTIVITY CHILD ----------------
class ActivityChild(db.Model):
    __tablename__ = "tbl_activity_child"

    activity_child_id = db.Column(db.Integer, primary_key=True)
    activity_master_id = db.Column(db.Integer, db.ForeignKey("tbl_activity_master.activity_master_id"), nullable=False)
    organizer = db.Column(db.String(255))
    venue = db.Column(db.String(255))
    duration = db.Column(db.String(50))
    description = db.Column(db.Text)
    certificate_url = db.Column(db.String(300))

# ---------------- PUBLICATION CHILD ----------------
class PublicationChild(db.Model):
    __tablename__ = "tbl_publication_child"

    publication_child_id = db.Column(db.Integer, primary_key=True)
    activity_master_id = db.Column(db.Integer, db.ForeignKey("tbl_activity_master.activity_master_id"), nullable=False)
    journal_or_conference = db.Column(db.String(255))
    issn_isbn = db.Column(db.String(50))
    authors = db.Column(db.String(255))
    description = db.Column(db.Text)
    publication_url = db.Column(db.String(300))
    certificate_url = db.Column(db.String(300))

# ---------------- PATENT CHILD ----------------
class PatentChild(db.Model):
    __tablename__ = "tbl_patent_child"

    patent_child_id = db.Column(db.Integer, primary_key=True)
    activity_master_id = db.Column(db.Integer, db.ForeignKey("tbl_activity_master.activity_master_id"), nullable=False)
    patent_no = db.Column(db.String(100))
    status = db.Column(db.String(50)) # Published / Granted
    application_date = db.Column(db.Date)
    description = db.Column(db.Text)
    certificate_url = db.Column(db.String(300))

# ---------------- ACHIEVEMENT CHILD ----------------
class AchievementChild(db.Model):
    __tablename__ = "tbl_achievement_child"

    achievement_child_id = db.Column(db.Integer, primary_key=True)
    activity_master_id = db.Column(db.Integer, db.ForeignKey("tbl_activity_master.activity_master_id"), nullable=False)
    award_name = db.Column(db.String(255))
    awarded_by = db.Column(db.String(255))
    award_date = db.Column(db.Date)
    description = db.Column(db.Text)
    certificate_url = db.Column(db.String(300))



# ---------------- CONTRIBUTION TYPES (NEW) ----------------
class ActivityType(db.Model):
    __tablename__ = "tbl_activity_type"

    activity_type_id = db.Column(db.Integer, primary_key=True)
    activity_type_category = db.Column(db.String(15), nullable=False)  # Activity / Publication / Patent
    activity_type_name = db.Column(db.String(20), nullable=False)      # Conference, Seminar, etc.
    is_active = db.Column(db.Boolean, default=True, nullable=False, server_default='1')

# ---------------- NOTIFICATIONS (NEW) ----------------
class Notification(db.Model):
    __tablename__ = "tbl_notification"

    notification_id = db.Column(db.Integer, primary_key=True)
    sender_type = db.Column(db.String(10), nullable=False) # 'admin' or 'faculty'
    receiver_type = db.Column(db.String(10), nullable=False) # 'admin' or 'faculty'
    receiver_id = db.Column(db.Integer) # faculty_id if receiver is faculty, 0/None if admin
    message = db.Column(db.String(300), nullable=False)
    target_route = db.Column(db.String(100)) # where to go when clicked
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=db.func.now())


# ---------------- FACULTY QR (NEW) ----------------
class FacultyQR(db.Model):
    __tablename__ = "tbl_faculty_qr"

    qr_id = db.Column(db.Integer, primary_key=True)
    publication_id = db.Column(db.Integer, db.ForeignKey("tbl_activity_master.activity_master_id"), nullable=False)
    qr_code_value = db.Column(db.String(255), nullable=False)
    qr_image = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)


# ---------------- PORTFOLIO (NEW) ----------------
class PortfolioModel(db.Model):
    __tablename__ = "tbl_portfolio"

    portfolio_id = db.Column(db.Integer, primary_key=True)
    faculty_id = db.Column(db.Integer, db.ForeignKey("tbl_faculty.faculty_id"), nullable=False)
    generated_on = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    portfolio_file = db.Column(db.String(255), nullable=False)

    # Optional: Relationship if needed
    # faculty = db.relationship("Faculty", backref=db.backref("portfolios", lazy=True))
# ---------------- BADGE CATEGORY (NEW) ----------------
class BadgeCategory(db.Model):
    __tablename__ = "tbl_badge_category"
    category_id = db.Column(db.Integer, primary_key=True)
    category_name = db.Column(db.String(100), nullable=False, unique=True)
    description = db.Column(db.String(255))
    is_active = db.Column(db.Boolean, default=True, nullable=False, server_default='1')

# ---------------- BADGE (NEW) ----------------
class Badge(db.Model):
    __tablename__ = "tbl_badge"

    badge_id = db.Column(db.Integer, primary_key=True)
    faculty_id = db.Column(db.Integer, db.ForeignKey("tbl_faculty.faculty_id"), nullable=False)
    badge_type = db.Column(db.String(50), nullable=False)  # Top Publisher, Most Active, etc.
    badge_year = db.Column(db.Integer)
    badge_value = db.Column(db.Integer)                   # The score or count that earned the badge
    remarks = db.Column(db.Text)
    is_manual = db.Column(db.Boolean, default=False)      # New: To prevent auto-deletion of manual badges
    is_active = db.Column(db.Boolean, default=True, nullable=False, server_default='1')
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
# ---------------- TIMELINE ----------------
class Timeline(db.Model):
    __tablename__ = "tbl_timeline"

    timeline_id = db.Column(db.Integer, primary_key=True)
    faculty_id = db.Column(db.Integer, db.ForeignKey("tbl_faculty.faculty_id"), nullable=False)
    year = db.Column(db.Integer, nullable=False)
    event_title = db.Column(db.String(255), nullable=False)
    description = db.Column(db.Text)
    category = db.Column(db.String(100)) # e.g., Education, Career, Milestone
    approval_status = db.Column(db.String(20), default="Pending") # Pending, Approved, Disapproved
    admin_remark = db.Column(db.Text, nullable=True)
    is_active = db.Column(db.Boolean, default=True)
    activation_requested = db.Column(db.Boolean, default=False)
    deactivated_by_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
