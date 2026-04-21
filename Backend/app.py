from sqlalchemy import text
from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv
from datetime import datetime
import os

# Load environment variables from .env file
load_dotenv()

from config import Config
from models import db, Faculty, ActivityMaster, ActivityChild, PublicationChild, PatentChild, AchievementChild, Login, Department, Profile, ActivityType, Notification, FacultyQR, PortfolioModel, Badge, BadgeCategory, Timeline

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)

# Initialize database
db.init_app(app)

# Create tables
with app.app_context():
    db.create_all()

# --- Upload Configuration ---
UPLOAD_FOLDER = 'uploads/profiles'
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
CERT_FOLDER = 'uploads/certificates'
if not os.path.exists(CERT_FOLDER):
    os.makedirs(CERT_FOLDER)
app.config['CERT_FOLDER'] = CERT_FOLDER
from flask import send_from_directory

@app.route('/uploads/profiles/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.route('/uploads/certificates/<filename>')
def serve_certificate(filename):
    return send_from_directory(app.config['CERT_FOLDER'], filename)

@app.route('/api/upload-certificate', methods=['POST'])
def upload_certificate():
    if 'file' not in request.files:
        return jsonify({"message": "No file part"}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({"message": "No selected file"}), 400
    if file:
        filename = secure_filename(f"{int(time.time())}_{file.filename}")
        file.save(os.path.join(app.config['CERT_FOLDER'], filename))
        return jsonify({
            "message": "File uploaded",
            "url": f"http://localhost:5000/uploads/certificates/{filename}"
        }), 200

@app.route('/qr_codes/<filename>')
def serve_qr_image(filename):
    return send_from_directory('qr_codes', filename)

@app.route('/portfolios/<filename>')
def serve_portfolio(filename):
    return send_from_directory('portfolios', filename)

from werkzeug.utils import secure_filename
import time


# ---------------- TEST DATABASE CONNECTION ----------------
@app.route("/api/test-db", methods=["GET"])
def test_db():
    try:
        # Simple query to test connection
        result = db.session.execute(text("SELECT 1"))
        return jsonify({"message": "Database connection successful"}), 200
    except Exception as e:
        return jsonify({"message": f"Database connection failed: {str(e)}"}), 500


# ---------------- HOME ROUTE ----------------
@app.route("/")
def home():
    return jsonify({"message": "FRAMES Backend is Running"})


# ---------------- DASHBOARD STATS ----------------
@app.route("/api/admin/stats", methods=["GET"])
def get_dashboard_stats():
    try:
        dept_count = Department.query.count()
        faculty_count = Faculty.query.count()
        publication_count = PublicationChild.query.count()
        activity_count = ActivityChild.query.count()
        patent_count = PatentChild.query.count()
        
        return jsonify({
            "departments": dept_count,
            "faculty": faculty_count,
            "publications": publication_count,
            "activities": activity_count,
            "patents": patent_count
        }), 200
    except Exception as e:
        return jsonify({"message": str(e)}), 500


# ---------------- LOGIN ROUTE ----------------
@app.route("/api/login", methods=["POST"])
def login():
    data = request.json
    
    if not data.get("username") or not data.get("password"):
        return jsonify({"message": "Username and password are required"}), 400
    
    # Query the tbl_login table
    user = Login.query.filter_by(username=data["username"]).first()
    
    if not user:
        return jsonify({"message": "Invalid username or password"}), 401
    
    # Check password (plain text comparison)
    if user.password != data["password"]:
        return jsonify({"message": "Invalid username or password"}), 401
    
    # Get faculty details if login_type is faculty
    faculty_info = None
    if user.login_type.lower() == "faculty":
        # Join with Department to get department name
        result = db.session.query(Faculty, Department).outerjoin(Department, Faculty.dept_id == Department.dept_id).filter(Faculty.college_mail == data["username"]).first()
        
        if result:
            faculty, dept = result
            faculty_info = {
                "faculty_id": faculty.faculty_id,
                "name": faculty.name,
                "qualification": faculty.qualification,
                "designation": faculty.designation,
                "college_mail": faculty.college_mail,
                "department_id": faculty.dept_id,
                "department": dept.dept_name if dept else "Unknown",
                "department_is_active": (dept.is_active if dept and dept.is_active is not None else True),
                "experience": faculty.experience,
                "status": faculty.status,
                "join_date": faculty.join_date.strftime("%Y-%m-%d") if faculty.join_date else None,
                "login_id": user.login_id,
                "password": user.password # Including for display in notch
            }
    
    return jsonify({
        "message": "Login successful",
        "login_id": user.login_id,
        "username": user.username,
        "login_type": user.login_type,
        "faculty_info": faculty_info
    }), 200


# ---------------- FORGOT PASSWORD ----------------
@app.route("/api/forgot-password", methods=["POST"])
def forgot_password():
    data = request.json
    username = data.get("username")
    
    if not username:
        return jsonify({"message": "Username is required"}), 400
        
    user = Login.query.filter_by(username=username).first()
    if not user:
        return jsonify({"message": "If this username exists, instructions have been sent."}), 200 # Security best practice
        
    # In a real app, send email here. For now, we simulate success.
    return jsonify({"message": "Password reset instructions have been sent to your registered contact."}), 200


# ---------------- REGISTER FACULTY ----------------
@app.route("/api/register", methods=["POST"])
def register_faculty():
    try:
        data = request.json
        
        # Check if email already exists
        existing_user = Faculty.query.filter_by(college_mail=data["email"]).first()
        if existing_user:
            return jsonify({"message": "Email already registered"}), 400

        dept_id = data.get("department")


        # Handle date parsing safely
        join_date_str = data.get("join_date", "")
        join_date_val = datetime.now().date() # Default
        
        if join_date_str:
            try:
                join_date_val = datetime.strptime(join_date_str, "%Y-%m-%d").date()
            except ValueError:
                pass # Keep default

        dept_id = data.get("department")
        
        # Check if HOD already exists for this department
        if data.get("designation") == "Head of Department" and dept_id:
            existing_hod = Faculty.query.filter_by(dept_id=dept_id, designation="Head of Department").first()
            if existing_hod:
                return jsonify({"message": f"This department already has a Head of Department ({existing_hod.name})."}), 400

        new_faculty = Faculty(
            name=data["name"],
            college_mail=data["email"],
            dept_id=dept_id,
            designation=data.get("designation"),
            qualification=data.get("qualification"),
            experience=data.get("experience", 0),
            status=data.get("status", "Active"), 
            gender=data.get("gender", "Male"),
            join_date=join_date_val
        )

        db.session.add(new_faculty)
        
        # If password is provided, create login entry
        if data.get("password"):
            new_login = Login(
                username=data["email"],
                password=data["password"],
                login_type="faculty"
            )
            db.session.add(new_login)

        db.session.commit()

        return jsonify({"message": "Faculty registered successfully"}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Server Error: {str(e)}"}), 500


# ---------------- GET ALL FACULTY ----------------
@app.route("/api/faculty", methods=["GET"])
def get_all_faculty():
    # Join Faculty and Department to get department name
    results = db.session.query(Faculty, Department).outerjoin(Department, Faculty.dept_id == Department.dept_id).all()

    output = []
    for faculty, dept in results:
        badges = Badge.query.filter_by(faculty_id=faculty.faculty_id).all()
        output.append({
            "id": faculty.faculty_id,
            "name": faculty.name,
            "email": faculty.college_mail,
            "department": dept.dept_name if dept else "Unknown",
            "dept_id": faculty.dept_id,
            "designation": faculty.designation,
            "qualification": faculty.qualification,
            "experience": faculty.experience,
            "status": faculty.status,
            "gender": faculty.gender,
            "join_date": faculty.join_date.strftime("%Y-%m-%d") if faculty.join_date else None,
            "badges": [{"id": b.badge_id, "type": b.badge_type, "year": b.badge_year} for b in badges]
        })

    return jsonify(output)


# ---------------- GET SINGLE FACULTY ----------------
@app.route("/api/faculty/<int:faculty_id>", methods=["GET"])
def get_faculty_by_id(faculty_id):
    faculty = Faculty.query.get(faculty_id)

    if not faculty:
        return jsonify({"message": "Faculty not found"}), 404
        
    dept_name = "Unknown"
    dept_is_active = True
    if faculty.dept_id:
        dept = Department.query.get(faculty.dept_id)
        if dept:
            dept_name = dept.dept_name
            dept_is_active = dept.is_active if dept.is_active is not None else True

    # Fetch login details for password
    login_info = Login.query.filter_by(username=faculty.college_mail).first()
    
    badges = Badge.query.filter_by(faculty_id=faculty.faculty_id).all()
    return jsonify({
        "faculty_id": faculty.faculty_id,
        "id": faculty.faculty_id, # for compatibility
        "name": faculty.name,
        "email": faculty.college_mail,
        "college_mail": faculty.college_mail, # for compatibility
        "department": dept_name,
        "department_is_active": dept_is_active,
        "dept_id": faculty.dept_id,
        "designation": faculty.designation,
        "qualification": faculty.qualification,
        "experience": faculty.experience,
        "status": faculty.status,
        "gender": faculty.gender,
        "join_date": faculty.join_date.strftime("%Y-%m-%d") if faculty.join_date else None,
        "password": login_info.password if login_info else "",
        "badges": [{"id": b.badge_id, "badge_type": b.badge_type, "badge_year": b.badge_year, "remarks": b.remarks} for b in badges]
    })


# ---------------- UPDATE FACULTY ----------------
@app.route("/api/faculty/<int:faculty_id>", methods=["PUT"])
def update_faculty(faculty_id):
    try:
        faculty = Faculty.query.get(faculty_id)
        if not faculty:
            return jsonify({"message": "Faculty not found"}), 404
        
        data = request.json
        
        if not data:
            return jsonify({"message": "No data provided"}), 400

        # Update name (no uniqueness restriction — names can repeat)
        if "name" in data:
            faculty.name = data["name"]
            
        if "qualification" in data: faculty.qualification = data["qualification"]
        
        if "designation" in data:
            new_designation = data["designation"]
            # Check if HOD already exists for this department (excluding current faculty)
            if new_designation == "Head of Department":
                dept_id = data.get("department", faculty.dept_id)
                existing_hod = Faculty.query.filter_by(dept_id=dept_id, designation="Head of Department").filter(Faculty.faculty_id != faculty_id).first()
                if existing_hod:
                    return jsonify({"message": f"This department already has a Head of Department ({existing_hod.name})."}), 400
            faculty.designation = new_designation
        if "experience" in data: faculty.experience = data["experience"]
        if "status" in data: faculty.status = data["status"]
        if "gender" in data: faculty.gender = data["gender"]
        
        # Check email uniqueness if changing
        if "email" in data and data["email"] != faculty.college_mail:
            existing = Faculty.query.filter_by(college_mail=data["email"]).first()
            if existing:
                return jsonify({"message": "Email already in use"}), 400
            faculty.college_mail = data["email"]
            
        if "department" in data: faculty.dept_id = data["department"]
        
        # Handle Date
        if "join_date" in data:
            date_str = data["join_date"]
            if date_str:
                try:
                    faculty.join_date = datetime.strptime(date_str, "%Y-%m-%d").date()
                except ValueError:
                    # Log error ideally
                    pass 
        
        db.session.commit()
        return jsonify({"message": "Faculty updated successfully"}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Server Error: {str(e)}"}), 500


# ---------------- DELETE FACULTY ----------------
@app.route("/api/faculty/<int:faculty_id>", methods=["DELETE"])
def delete_faculty(faculty_id):
    faculty = Faculty.query.get(faculty_id)
    if not faculty:
        return jsonify({"message": "Faculty not found"}), 404
    
    try:
        # Also delete login if exists? 
        # For now just delete faculty. Ideally should delete linked login.
        existing_login = Login.query.filter_by(username=faculty.college_mail).first()
        if existing_login:
            db.session.delete(existing_login)
            
        db.session.delete(faculty)
        db.session.commit()
        return jsonify({"message": "Faculty deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500


# ---------------- SET FACULTY CREDENTIALS ----------------
@app.route("/api/faculty/credentials", methods=["POST"])
def set_faculty_credentials():
    try:
        data = request.json
        faculty_id = data.get("faculty_id")
        password = data.get("password")
        # Username is implied from faculty email, but frontend sends it too.
        # Let's trust the faculty_id to find the email to be safe.
        
        if not faculty_id or not password:
             return jsonify({"message": "Faculty ID and Password are required"}), 400

        faculty = Faculty.query.get(faculty_id)
        if not faculty:
            return jsonify({"message": "Faculty not found"}), 404

        email = faculty.college_mail
        
        # Check if login exists
        login_entry = Login.query.filter_by(username=email).first()
        
        if login_entry:
            # Update password
            login_entry.password = password
            # login_entry.login_type = "faculty" # ensure type
        else:
            # Create new login
            login_entry = Login(
                username=email,
                password=password,
                login_type="faculty"
            )
            db.session.add(login_entry)
            
        db.session.commit()
        
        # Create notification for faculty
        notif = Notification(
            sender_type="admin",
            receiver_type="faculty",
            receiver_id=faculty_id,
            message="Admin has updated your login credentials.",
            target_route="account_notch"
        )
        db.session.add(notif)
        db.session.commit()
        
        return jsonify({"message": "Credentials updated successfully"}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Server Error: {str(e)}"}), 500

@app.route("/api/faculty/credentials/<int:faculty_id>", methods=["GET"])
def get_faculty_credentials(faculty_id):
    faculty = Faculty.query.get(faculty_id)
    if not faculty:
        return jsonify({"message": "Faculty not found"}), 404
    
    login = Login.query.filter_by(username=faculty.college_mail).first()
    return jsonify({
        "username": faculty.college_mail,
        "password": login.password if login else ""
    }), 200


# ---------------- ADD PUBLICATION ----------------
@app.route("/api/publication", methods=["POST"])
def add_publication():
    try:
        data = request.json
        # 1. Create Master Entry
        master = ActivityMaster(
            faculty_id=data["faculty_id"],
            activity_type_id=data["activity_type_id"],
            title=data["title"],
            year=data["year"],
            approval_status="Pending" # Default
        )
        db.session.add(master)
        db.session.flush()

        # 2. Create Child Entry
        child = PublicationChild(
            activity_master_id=master.activity_master_id,
            journal_or_conference=data.get("journal_or_conference"),
            issn_isbn=data.get("issn_isbn"),
            authors=data.get("authors"),
            description=data.get("description"),
            publication_url=data.get("publication_url"),
            certificate_url=data.get("certificate_url")
        )
        db.session.add(child)
        
        # 3. Create Notification for Admin
        faculty = Faculty.query.get(data["faculty_id"])
        notif = Notification(
            sender_type="faculty",
            receiver_type="admin",
            receiver_id=0,
            message=f"Faculty {faculty.name if faculty else 'Unknown'} added a new publication: {master.title}",
            target_route=f"/admin/contributions/publication?id={master.activity_master_id}"
        )
        db.session.add(notif)
        
        db.session.commit()

        # Trigger badge recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except Exception as e:
            print(f"Error recalculating badges: {e}")

        return jsonify({"message": "Publication added successfully", "activity_master_id": master.activity_master_id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/publication/<int:faculty_id>", methods=["GET"])
def get_publications_by_faculty(faculty_id):
    # Join Master with PublicationChild
    results = db.session.query(ActivityMaster, PublicationChild, ActivityType)\
        .join(PublicationChild, ActivityMaster.activity_master_id == PublicationChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id).all()

    result = []
    for master, child, a_type in results:
        result.append({
            "activity_master_id": master.activity_master_id,
            "title": master.title,
            "year": master.year,
            "type_name": a_type.activity_type_name,
            "journal_or_conference": child.journal_or_conference,
            "issn_isbn": child.issn_isbn,
            "authors": child.authors,
            "description": child.description,
            "publication_url": child.publication_url,
            "certificate_url": child.certificate_url,
            "approval_status": master.approval_status,
            "is_active": getattr(master, "is_active", True),
            "activation_requested": getattr(master, "activation_requested", False),
            "admin_remark": master.admin_remark,
            "created_at": master.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })

    return jsonify(result)


@app.route("/api/publication/<int:master_id>", methods=["PUT"])
def update_publication(master_id):
    try:
        data = request.json
        master = ActivityMaster.query.get(master_id)
        if not master: return jsonify({"message": "Not found"}), 404
        
        child = PublicationChild.query.filter_by(activity_master_id=master_id).first()
        
        # Check if this is a faculty update (re-submission)
        faculty_id = data.get("faculty_id")
        is_faculty_update = faculty_id is not None
        
        master.title = data.get("title", master.title)
        master.year = data.get("year", master.year)
        master.activity_type_id = data.get("activity_type_id", master.activity_type_id)
        master.admin_remark = data.get("admin_remark", master.admin_remark)
        
        if child:
            child.journal_or_conference = data.get("journal_or_conference", child.journal_or_conference)
            child.issn_isbn = data.get("issn_isbn", child.issn_isbn)
            child.authors = data.get("authors", child.authors)
            child.publication_url = data.get("publication_url", child.publication_url)
            child.certificate_url = data.get("certificate_url", child.certificate_url)
        
        # If faculty is updating, notify admin
        if is_faculty_update:
            faculty = Faculty.query.get(faculty_id)
            if faculty:
                notif = Notification(
                    sender_type="faculty",
                    receiver_type="admin",
                    receiver_id=0,
                    message=f"{faculty.name} has re-updated their publication: {master.title}",
                    target_route=f"contribution_publication_{master_id}"
                )
                db.session.add(notif)
            
        db.session.commit()
        # Trigger recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass
        return jsonify({"message": "Updated successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/publication/<int:master_id>", methods=["DELETE"])
def delete_publication(master_id):
    try:
        master = ActivityMaster.query.get(master_id)
        if not master: return jsonify({"message": "Not found"}), 404
        db.session.delete(master)
        db.session.commit()
        # Trigger recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass
        return jsonify({"message": "Deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500


@app.route("/api/activity", methods=["POST"])
def add_activity():
    try:
        data = request.json
        # 1. Create Master Entry
        master = ActivityMaster(
            faculty_id=data["faculty_id"],
            activity_type_id=data["activity_type_id"],
            title=data["title"],
            year=data["year"],
            approval_status="Pending"
        )
        db.session.add(master)
        db.session.flush()

        # 2. Create Child Entry
        child = ActivityChild(
            activity_master_id=master.activity_master_id,
            organizer=data.get("organizer"),
            venue=data.get("venue"),
            duration=data.get("duration"),
            description=data.get("description"),
            certificate_url=data.get("certificate_url")
        )
        db.session.add(child)

        # 3. Create Notification for Admin
        faculty = Faculty.query.get(data["faculty_id"])
        notif = Notification(
            sender_type="faculty",
            receiver_type="admin",
            receiver_id=0,
            message=f"Faculty {faculty.name if faculty else 'Unknown'} added a new activity: {master.title}",
            target_route=f"/admin/contributions/activity?id={master.activity_master_id}"
        )
        db.session.add(notif)

        db.session.commit()

        # Trigger badge recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass

        return jsonify({"message": "Activity added successfully", "activity_master_id": master.activity_master_id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/activity/<int:faculty_id>", methods=["GET"])
def get_activities_by_faculty(faculty_id):
    results = db.session.query(ActivityMaster, ActivityChild, ActivityType)\
        .join(ActivityChild, ActivityMaster.activity_master_id == ActivityChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id).all()

    result = []
    for master, child, a_type in results:
        result.append({
            "activity_master_id": master.activity_master_id,
            "title": master.title,
            "year": master.year,
            "type_name": a_type.activity_type_name,
            "organizer": child.organizer,
            "venue": child.venue,
            "duration": child.duration,
            "description": child.description,
            "certificate_url": child.certificate_url,
            "approval_status": master.approval_status,
            "is_active": getattr(master, "is_active", True),
            "activation_requested": getattr(master, "activation_requested", False),
            "admin_remark": master.admin_remark,
            "created_at": master.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })

    return jsonify(result)


@app.route("/api/activity/<int:master_id>", methods=["PUT"])
def update_activity(master_id):
    try:
        data = request.json
        master = ActivityMaster.query.get(master_id)
        if not master: return jsonify({"message": "Not found"}), 404
        
        child = ActivityChild.query.filter_by(activity_master_id=master_id).first()
        
        # Check if this is a faculty update (re-submission)
        faculty_id = data.get("faculty_id")
        is_faculty_update = faculty_id is not None
        
        master.title = data.get("title", master.title)
        master.year = data.get("year", master.year)
        master.activity_type_id = data.get("activity_type_id", master.activity_type_id)
        master.admin_remark = data.get("admin_remark", master.admin_remark)
        
        if child:
            child.organizer = data.get("organizer", child.organizer)
            child.venue = data.get("venue", child.venue)
            child.duration = data.get("duration", child.duration)
            child.certificate_url = data.get("certificate_url", child.certificate_url)
        
        # If faculty is updating, notify admin
        if is_faculty_update:
            faculty = Faculty.query.get(faculty_id)
            if faculty:
                notif = Notification(
                    sender_type="faculty",
                    receiver_type="admin",
                    receiver_id=0,
                    message=f"{faculty.name} has re-updated their activity: {master.title}",
                    target_route=f"contribution_activity_{master_id}"
                )
                db.session.add(notif)
            
        db.session.commit()

        # Trigger recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass

        return jsonify({"message": "Updated successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/activity/<int:master_id>", methods=["DELETE"])
def delete_activity(master_id):
    try:
        master = ActivityMaster.query.get(master_id)
        if not master: return jsonify({"message": "Not found"}), 404
        db.session.delete(master)
        db.session.commit()
        # Trigger recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass
        return jsonify({"message": "Deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

# ---------------- PATENT ROUTES ----------------

@app.route("/api/patent", methods=["POST"])
def add_patent():
    try:
        data = request.json

        # --- Uniqueness check for patent_no ---
        patent_no = data.get("patent_no", "").strip()
        if patent_no:
            existing = PatentChild.query.filter(
                db.func.lower(PatentChild.patent_no) == patent_no.lower()
            ).first()
            if existing:
                return jsonify({"message": f"Patent number '{patent_no}' already exists. Please use a unique patent number."}), 409

        master = ActivityMaster(
            faculty_id=data["faculty_id"],
            activity_type_id=data["activity_type_id"],
            title=data["title"],
            year=data["year"],
            approval_status="Pending"
        )
        db.session.add(master)
        db.session.flush()

        child = PatentChild(
            activity_master_id=master.activity_master_id,
            patent_no=patent_no or None,
            status=data.get("status"),
            application_date=datetime.strptime(data["application_date"], '%Y-%m-%d').date() if data.get("application_date") else None,
            description=data.get("description"),
            certificate_url=data.get("certificate_url")
        )
        db.session.add(child)

        # Create Notification for Admin
        faculty = Faculty.query.get(data["faculty_id"])
        notif = Notification(
            sender_type="faculty",
            receiver_type="admin",
            receiver_id=0,
            message=f"Faculty {faculty.name if faculty else 'Unknown'} added a new patent: {master.title}",
            target_route=f"/admin/contributions/patent?id={master.activity_master_id}"
        )
        db.session.add(notif)

        db.session.commit()

        # Trigger badge recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass

        return jsonify({"message": "Patent added successfully", "activity_master_id": master.activity_master_id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/patent/<int:faculty_id>", methods=["GET"])
def get_patents_by_faculty(faculty_id):
    results = db.session.query(ActivityMaster, PatentChild, ActivityType)\
        .join(PatentChild, ActivityMaster.activity_master_id == PatentChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id).all()

    result = []
    for master, child, a_type in results:
        result.append({
            "activity_master_id": master.activity_master_id,
            "title": master.title,
            "year": master.year,
            "type_name": a_type.activity_type_name,
            "patent_no": child.patent_no,
            "status": child.status,
            "application_date": child.application_date.strftime("%Y-%m-%d") if child.application_date else None,
            "description": child.description,
            "certificate_url": child.certificate_url,
            "approval_status": master.approval_status,
            "is_active": getattr(master, "is_active", True),
            "activation_requested": getattr(master, "activation_requested", False),
            "admin_remark": master.admin_remark,
            "created_at": master.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })

    return jsonify(result)


@app.route("/api/patent/<int:master_id>", methods=["PUT"])
def update_patent(master_id):
    try:
        data = request.json
        master = ActivityMaster.query.get(master_id)
        if not master: return jsonify({"message": "Not found"}), 404
        
        child = PatentChild.query.filter_by(activity_master_id=master_id).first()
        
        # --- Uniqueness check for patent_no (exclude self) ---
        new_patent_no = data.get("patent_no", "").strip() if data.get("patent_no") is not None else None
        if new_patent_no:
            existing = PatentChild.query.filter(
                db.func.lower(PatentChild.patent_no) == new_patent_no.lower(),
                PatentChild.activity_master_id != master_id
            ).first()
            if existing:
                return jsonify({"message": f"Patent number '{new_patent_no}' already exists. Please use a unique patent number."}), 409

        # Check if this is a faculty update (re-submission)
        faculty_id = data.get("faculty_id")
        is_faculty_update = faculty_id is not None
        
        master.title = data.get("title", master.title)
        master.year = data.get("year", master.year)
        master.activity_type_id = data.get("activity_type_id", master.activity_type_id)
        master.admin_remark = data.get("admin_remark", master.admin_remark)
        
        if child:
            child.patent_no = new_patent_no if new_patent_no is not None else child.patent_no
            child.status = data.get("status", child.status)
            if data.get("application_date"):
                child.application_date = datetime.strptime(data["application_date"], '%Y-%m-%d').date()
            child.certificate_url = data.get("certificate_url", child.certificate_url)
        
        # If faculty is updating, notify admin
        if is_faculty_update:
            faculty = Faculty.query.get(faculty_id)
            if faculty:
                notif = Notification(
                    sender_type="faculty",
                    receiver_type="admin",
                    receiver_id=0,
                    message=f"{faculty.name} has re-updated their patent: {master.title}",
                    target_route=f"contribution_patent_{master_id}"
                )
                db.session.add(notif)
            
        db.session.commit()
        # Trigger recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass
        return jsonify({"message": "Updated successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/patent/<int:master_id>", methods=["DELETE"])
def delete_patent(master_id):
    try:
        master = ActivityMaster.query.get(master_id)
        if not master: return jsonify({"message": "Not found"}), 404
        db.session.delete(master)
        db.session.commit()
        # Trigger recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass
        return jsonify({"message": "Deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500


# ---------------- ACHIEVEMENT ROUTES ----------------

@app.route("/api/achievement", methods=["POST"])
def add_achievement():
    try:
        data = request.json
        master = ActivityMaster(
            faculty_id=data["faculty_id"],
            activity_type_id=data["activity_type_id"],
            title=data["title"],
            year=data["year"],
            approval_status="Pending"
        )
        db.session.add(master)
        db.session.flush()

        child = AchievementChild(
            activity_master_id=master.activity_master_id,
            award_name=data.get("award_name"),
            awarded_by=data.get("awarded_by"),
            award_date=datetime.strptime(data["award_date"], '%Y-%m-%d').date() if data.get("award_date") else None,
            description=data.get("description"),
            certificate_url=data.get("certificate_url")
        )
        db.session.add(child)

        # Create Notification for Admin
        faculty = Faculty.query.get(data["faculty_id"])
        notif = Notification(
            sender_type="faculty",
            receiver_type="admin",
            receiver_id=0,
            message=f"Faculty {faculty.name if faculty else 'Unknown'} added a new achievement: {master.title}",
            target_route=f"/admin/contributions/achievement?id={master.activity_master_id}"
        )
        db.session.add(notif)

        db.session.commit()

        # Trigger badge recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass

        return jsonify({"message": "Achievement added successfully", "activity_master_id": master.activity_master_id}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/achievement/<int:faculty_id>", methods=["GET"])
def get_achievements_by_faculty(faculty_id):
    results = db.session.query(ActivityMaster, AchievementChild, ActivityType)\
        .join(AchievementChild, ActivityMaster.activity_master_id == AchievementChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id).all()

    result = []
    for master, child, a_type in results:
        result.append({
            "activity_master_id": master.activity_master_id,
            "title": master.title,
            "year": master.year,
            "type_name": a_type.activity_type_name,
            "award_name": child.award_name,
            "awarded_by": child.awarded_by,
            "award_date": child.award_date.strftime("%Y-%m-%d") if child.award_date else None,
            "description": child.description,
            "certificate_url": child.certificate_url,
            "approval_status": master.approval_status,
            "is_active": getattr(master, "is_active", True),
            "activation_requested": getattr(master, "activation_requested", False),
            "admin_remark": master.admin_remark,
            "created_at": master.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })

    return jsonify(result)


@app.route("/api/achievement/<int:master_id>", methods=["PUT"])
def update_achievement(master_id):
    try:
        data = request.json
        master = ActivityMaster.query.get(master_id)
        if not master: return jsonify({"message": "Not found"}), 404
        
        child = AchievementChild.query.filter_by(activity_master_id=master_id).first()
        
        # Check if this is a faculty update (re-submission)
        faculty_id = data.get("faculty_id")
        is_faculty_update = faculty_id is not None
        
        master.title = data.get("title", master.title)
        master.year = data.get("year", master.year)
        master.activity_type_id = data.get("activity_type_id", master.activity_type_id)
        master.admin_remark = data.get("admin_remark", master.admin_remark)
        
        if child:
            child.award_name = data.get("award_name", child.award_name)
            child.awarded_by = data.get("awarded_by", child.awarded_by)
            child.certificate_url = data.get("certificate_url", child.certificate_url)
            if data.get("award_date"):
                child.award_date = datetime.strptime(data["award_date"], '%Y-%m-%d').date()
        
        # If faculty is updating, notify admin
        if is_faculty_update:
            faculty = Faculty.query.get(faculty_id)
            if faculty:
                notif = Notification(
                    sender_type="faculty",
                    receiver_type="admin",
                    receiver_id=0,
                    message=f"{faculty.name} has re-updated their achievement: {master.title}",
                    target_route=f"contribution_achievement_{master_id}"
                )
                db.session.add(notif)
            
        db.session.commit()
        # Trigger recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass
        return jsonify({"message": "Updated successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/achievement/<int:master_id>", methods=["DELETE"])
def delete_achievement(master_id):
    try:
        master = ActivityMaster.query.get(master_id)
        if not master: return jsonify({"message": "Not found"}), 404
        db.session.delete(master)
        db.session.commit()
        # Trigger recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass
        return jsonify({"message": "Deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500


# ---------------- DEPARTMENT ROUTES ----------------

@app.route("/api/departments", methods=["GET"])
def get_departments():
    """Public endpoint - only returns ACTIVE departments"""
    departments = Department.query.filter_by(is_active=True).all()
    result = []
    for d in departments:
        result.append({
            "dept_id": d.dept_id,
            "dept_name": d.dept_name,
            "is_active": d.is_active
        })
    return jsonify(result)

@app.route("/api/admin/departments", methods=["GET"])
def get_all_departments_admin():
    """Admin endpoint - returns ALL departments including inactive"""
    departments = Department.query.all()
    result = []
    for d in departments:
        result.append({
            "dept_id": d.dept_id,
            "dept_name": d.dept_name,
            "is_active": d.is_active if d.is_active is not None else True
        })
    return jsonify(result)

@app.route("/api/departments/<int:dept_id>", methods=["GET"])
def get_department_by_id(dept_id):
    dept = Department.query.get(dept_id)
    if not dept:
        return jsonify({"message": "Department not found"}), 404
    return jsonify({
        "dept_id": dept.dept_id,
        "dept_name": dept.dept_name,
        "is_active": dept.is_active if dept.is_active is not None else True
    })

@app.route("/api/departments", methods=["POST"])
def add_department():
    data = request.json
    if not data.get("dept_name"):
        return jsonify({"message": "Department name is required"}), 400
    
    new_dept = Department(dept_name=data["dept_name"], is_active=True)
    db.session.add(new_dept)
    db.session.commit()
    return jsonify({"message": "Department added successfully", "dept_id": new_dept.dept_id}), 201

@app.route("/api/departments/<int:dept_id>", methods=["PUT"])
def update_department(dept_id):
    dept = Department.query.get(dept_id)
    if not dept:
        return jsonify({"message": "Department not found"}), 404
    
    data = request.json
    if data.get("dept_name"):
        dept.dept_name = data["dept_name"]
    if "is_active" in data:
        dept.is_active = bool(data["is_active"])
    
    db.session.commit()
    return jsonify({"message": "Department updated successfully"}), 200

@app.route("/api/departments/<int:dept_id>/toggle-status", methods=["PATCH"])
def toggle_department_status(dept_id):
    """Toggle department active/inactive status"""
    dept = Department.query.get(dept_id)
    if not dept:
        return jsonify({"message": "Department not found"}), 404
    
    try:
        current_status = dept.is_active if dept.is_active is not None else True
        dept.is_active = not current_status
        db.session.commit()
        status_label = "Active" if dept.is_active else "Inactive"
        return jsonify({
            "message": f"Department set to {status_label}",
            "dept_id": dept.dept_id,
            "dept_name": dept.dept_name,
            "is_active": dept.is_active
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/departments/<int:dept_id>", methods=["DELETE"])
def delete_department(dept_id):
    dept = Department.query.get(dept_id)
    if not dept:
        return jsonify({"message": "Department not found"}), 404
    
    try:
        db.session.delete(dept)
        db.session.commit()
        return jsonify({"message": "Department deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Cannot delete department. It may have associated faculty. Error: {str(e)}"}), 400

# ---------------- PROFILE MANAGEMENT ----------------

@app.route("/api/profile/<int:faculty_id>", methods=["GET"])
def get_profile(faculty_id):
    profile = Profile.query.filter_by(faculty_id=faculty_id).first()
    if not profile:
        # Return default empty profile if not exists
        return jsonify({
            "bio": "",
            "research_interest": "",
            "profile_photo": ""
        }), 200
    
    return jsonify({
        "bio": profile.bio,
        "research_interest": profile.research_interest,
        "profile_photo": profile.profile_photo,
        "last_updated": profile.last_updated.strftime("%Y-%m-%d %H:%M:%S")
    }), 200

# ---------------- TIMELINE VIEW ----------------
@app.route("/api/public/faculty/timeline/<int:faculty_id>", methods=["GET"])
def get_faculty_timeline(faculty_id):
    # Fetch all types of contributions
    # 1. Publications
    publications = db.session.query(ActivityMaster, PublicationChild, ActivityType)\
        .join(PublicationChild, ActivityMaster.activity_master_id == PublicationChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id, ActivityMaster.approval_status == 'Approved', ActivityMaster.is_active == True, ActivityMaster.is_active == True).all()
        
    # 2. Activities
    activities = db.session.query(ActivityMaster, ActivityChild, ActivityType)\
        .join(ActivityChild, ActivityMaster.activity_master_id == ActivityChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id, ActivityMaster.approval_status == 'Approved', ActivityMaster.is_active == True, ActivityMaster.is_active == True).all()
        
    # 3. Patents
    patents = db.session.query(ActivityMaster, PatentChild, ActivityType)\
        .join(PatentChild, ActivityMaster.activity_master_id == PatentChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id, ActivityMaster.approval_status == 'Approved', ActivityMaster.is_active == True, ActivityMaster.is_active == True).all()
        
    # 4. Achievements
    achievements = db.session.query(ActivityMaster, AchievementChild, ActivityType)\
        .join(AchievementChild, ActivityMaster.activity_master_id == AchievementChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id, ActivityMaster.approval_status == 'Approved', ActivityMaster.is_active == True, ActivityMaster.is_active == True).all()
        
    # 5. Badges (Filtered)
    active_cats = [c.category_name for c in BadgeCategory.query.filter_by(is_active=True).all()]
    badges = Badge.query.filter(Badge.faculty_id == faculty_id, Badge.is_active == True, Badge.badge_type.in_(active_cats)).all()
    
    # 6. Manual Timeline Entries
    manual_entries = Timeline.query.filter_by(faculty_id=faculty_id, approval_status='Approved', is_active=True).all()
    
    # 7. Faculty Basic Info (for join date)
    faculty = Faculty.query.get(faculty_id)
    
    timeline = []
    
    # Milestone: Joining the institution
    if faculty and faculty.join_date:
        timeline.append({
            "year": faculty.join_date.year,
            "type": "Career",
            "title": "Journey Begins",
            "description": f"Joined the institution as {faculty.designation}.",
            "category": "Milestone"
        })
    
    for m, c, t in publications:
        timeline.append({
            "year": int(m.year) if m.year else 0,
            "type": "Publication",
            "title": m.title,
            "description": f"Published research in {c.journal_or_conference}.",
            "category": t.activity_type_name
        })
        
    for m, c, t in activities:
        timeline.append({
            "year": int(m.year) if m.year else 0,
            "type": "Activity",
            "title": m.title,
            "description": f"Participated in {t.activity_type_name} at {c.organizer}.",
            "category": t.activity_type_name
        })
        
    for m, c, t in patents:
        timeline.append({
            "year": int(m.year) if m.year else 0,
            "type": "Patent",
            "title": m.title,
            "description": f"Registered Patent: {c.patent_no} ({c.status}).",
            "category": t.activity_type_name
        })
        
    for m, c, t in achievements:
        timeline.append({
            "year": int(m.year) if m.year else 0,
            "type": "Achievement",
            "title": m.title,
            "description": f"Received '{c.award_name}' recognition.",
            "category": t.activity_type_name
        })
        
    for b in badges:
        timeline.append({
            "year": b.badge_year,
            "type": "Badge",
            "title": b.badge_type,
            "description": b.remarks or f"Honored with {b.badge_type} award.",
            "category": "Academy Honor"
        })
        
    for entry in manual_entries:
        timeline.append({
            "id": entry.timeline_id,
            "year": entry.year,
            "type": "Manual",
            "title": entry.event_title,
            "description": entry.description,
            "category": entry.category
        })
        
    # Sort by year ascending
    timeline.sort(key=lambda x: x["year"] if x["year"] else 0)

    # If timeline is very empty (only join date), try to add "base" journeys from info/bio
    if len(timeline) <= 1:
        if faculty:
            # Prefer join_date, fallback to current year - experience or current year
            base_year = faculty.join_date.year if faculty.join_date else datetime.now().year
            exp = int(faculty.experience) if str(faculty.experience).isdigit() else 5
            
            timeline.append({
                "year": base_year - exp if base_year else 2018,
                "type": "History",
                "title": "Career Dawn",
                "description": f"Began professional journey in academia as {faculty.designation or 'a faculty member'}.",
                "category": "Career"
            })
            timeline.append({
                "year": base_year - (exp + 2) if base_year else 2016,
                "type": "History",
                "title": "Academic Foundation",
                "description": f"Completed {faculty.qualification or 'Post Graduate'} studies with distinction.",
                "category": "Education"
            })
            timeline.sort(key=lambda x: x["year"] if x["year"] else 0)

    return jsonify(timeline), 200

# ---------------- TIMELINE MANAGEMENT (CRUD) ----------------
@app.route("/api/timeline/<int:faculty_id>", methods=["GET"])
def get_manual_timeline(faculty_id):
    entries = Timeline.query.filter_by(faculty_id=faculty_id).order_by(Timeline.year.asc()).all()
    return jsonify([{
        "timeline_id": e.timeline_id,
        "year": e.year,
        "event_title": e.event_title,
        "description": e.description,
        "category": e.category,
        "approval_status": e.approval_status,
        "admin_remark": e.admin_remark,
        "is_active": getattr(e, "is_active", True),
        "activation_requested": getattr(e, "activation_requested", False)
    } for e in entries])

@app.route("/api/timeline", methods=["POST"])
def add_timeline_entry():
    data = request.json
    try:
        entry = Timeline(
            faculty_id=data["faculty_id"],
            year=data["year"],
            event_title=data["event_title"],
            description=data.get("description", ""),
            category=data.get("category", "Milestone"),
            approval_status="Approved"
        )
        db.session.add(entry)
        db.session.flush()

        # Create Notification for Admin
        faculty = Faculty.query.get(data["faculty_id"])
        notif = Notification(
            sender_type="faculty",
            receiver_type="admin",
            receiver_id=0,
            message=f"Faculty {faculty.name if faculty else 'Unknown'} added a new timeline event: {entry.event_title}",
            target_route=f"/admin/contributions/timeline?id={entry.timeline_id}"
        )
        db.session.add(notif)

        db.session.commit()
        return jsonify({"message": "Timeline entry added"}), 201
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@app.route("/api/timeline/<int:id>", methods=["PUT"])
def update_timeline_entry(id):
    data = request.json
    entry = Timeline.query.get(id)
    if not entry: return jsonify({"message": "Not found"}), 404
    
    entry.year = data.get("year", entry.year)
    entry.event_title = data.get("event_title", entry.event_title)
    entry.description = data.get("description", entry.description)
    entry.category = data.get("category", entry.category)
    
    db.session.commit()
    return jsonify({"message": "Updated"}), 200

@app.route("/api/timeline/<int:id>", methods=["DELETE"])
def delete_timeline_entry(id):
    entry = Timeline.query.get(id)
    if not entry: return jsonify({"message": "Not found"}), 404
    db.session.delete(entry)
    db.session.commit()
    return jsonify({"message": "Removed"}), 200

@app.route("/api/profile", methods=["POST"])
def update_profile():
    try:
        data = request.json
        faculty_id = data.get("faculty_id")
        if not faculty_id:
            return jsonify({"message": "Faculty ID is required"}), 400
            
        profile = Profile.query.filter_by(faculty_id=faculty_id).first()
        
        if not profile:
            profile = Profile(faculty_id=faculty_id)
            db.session.add(profile)
            
        profile.bio = data.get("bio", profile.bio)
        profile.research_interest = data.get("research_interest", profile.research_interest)
        profile.profile_photo = data.get("profile_photo", profile.profile_photo)
        profile.last_updated = datetime.utcnow()
        
        db.session.commit()
        return jsonify({"message": "Profile updated successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/profile/upload", methods=["POST"])
def upload_profile_photo():
    try:
        if 'photo' not in request.files:
            return jsonify({"message": "No file part"}), 400
        
        file = request.files['photo']
        if file.filename == '':
            return jsonify({"message": "No selected file"}), 400
            
        if file:
            filename = secure_filename(f"{int(time.time())}_{file.filename}")
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            
            # Return the URL to access the photo
            photo_url = f"http://localhost:5000/uploads/profiles/{filename}"
            return jsonify({"photo_url": photo_url}), 200
            
    except Exception as e:
        return jsonify({"message": str(e)}), 500

# ---------------- ADMIN CONTRIBUTION VIEW ----------------

@app.route("/api/admin/contributions/publication", methods=["GET"])
def admin_get_all_publications():
    results = db.session.query(ActivityMaster, PublicationChild, ActivityType, Faculty, Department)\
        .join(PublicationChild, ActivityMaster.activity_master_id == PublicationChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .join(Faculty, ActivityMaster.faculty_id == Faculty.faculty_id)\
        .outerjoin(Department, Faculty.dept_id == Department.dept_id).all()
    
    result = []
    for master, child, a_type, fac, dept in results:
        result.append({
            "activity_master_id": master.activity_master_id,
            "faculty_name": fac.name,
            "department": dept.dept_name if dept else "N/A",
            "title": master.title,
            "year": master.year,
            "type_name": a_type.activity_type_name,
            "journal_or_conference": child.journal_or_conference,
            "issn_isbn": child.issn_isbn,
            "authors": child.authors,
            "description": child.description,
            "publication_url": child.publication_url,
            "created_at": master.created_at.strftime("%Y-%m-%d"),
            "approval_status": master.approval_status,
            "is_active": getattr(master, "is_active", True),
            "activation_requested": getattr(master, "activation_requested", False),
            "admin_remark": master.admin_remark,
            "certificate_url": child.certificate_url
        })
    return jsonify(result)

@app.route("/api/admin/contributions/activity", methods=["GET"])
def admin_get_all_activities():
    results = db.session.query(ActivityMaster, ActivityChild, ActivityType, Faculty, Department)\
        .join(ActivityChild, ActivityMaster.activity_master_id == ActivityChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .join(Faculty, ActivityMaster.faculty_id == Faculty.faculty_id)\
        .outerjoin(Department, Faculty.dept_id == Department.dept_id).all()
    
    result = []
    for master, child, a_type, fac, dept in results:
        result.append({
            "activity_master_id": master.activity_master_id,
            "faculty_name": fac.name,
            "department": dept.dept_name if dept else "N/A",
            "title": master.title,
            "year": master.year,
            "type_name": a_type.activity_type_name,
            "organizer": child.organizer,
            "venue": child.venue,
            "duration": child.duration,
            "description": child.description,
            "created_at": master.created_at.strftime("%Y-%m-%d"),
            "approval_status": master.approval_status,
            "is_active": getattr(master, "is_active", True),
            "activation_requested": getattr(master, "activation_requested", False),
            "admin_remark": master.admin_remark,
            "certificate_url": child.certificate_url
        })
    return jsonify(result)

@app.route("/api/admin/contributions/patent", methods=["GET"])
def admin_get_all_patents():
    results = db.session.query(ActivityMaster, PatentChild, ActivityType, Faculty, Department)\
        .join(PatentChild, ActivityMaster.activity_master_id == PatentChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .join(Faculty, ActivityMaster.faculty_id == Faculty.faculty_id)\
        .outerjoin(Department, Faculty.dept_id == Department.dept_id).all()
    
    result = []
    for master, child, a_type, fac, dept in results:
        result.append({
            "activity_master_id": master.activity_master_id,
            "faculty_name": fac.name,
            "department": dept.dept_name if dept else "N/A",
            "title": master.title,
            "year": master.year,
            "type_name": a_type.activity_type_name,
            "patent_no": child.patent_no,
            "status": child.status,
            "application_date": child.application_date.strftime("%Y-%m-%d") if child.application_date else None,
            "description": child.description,
            "created_at": master.created_at.strftime("%Y-%m-%d"),
            "approval_status": master.approval_status,
            "is_active": getattr(master, "is_active", True),
            "activation_requested": getattr(master, "activation_requested", False),
            "admin_remark": master.admin_remark,
            "certificate_url": child.certificate_url
        })
    return jsonify(result)

@app.route("/api/admin/contributions/achievement", methods=["GET"])
def admin_get_all_achievements():
    results = db.session.query(ActivityMaster, AchievementChild, ActivityType, Faculty, Department)\
        .join(AchievementChild, ActivityMaster.activity_master_id == AchievementChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .join(Faculty, ActivityMaster.faculty_id == Faculty.faculty_id)\
        .outerjoin(Department, Faculty.dept_id == Department.dept_id).all()
    
    result = []
    for master, child, a_type, fac, dept in results:
        result.append({
            "activity_master_id": master.activity_master_id,
            "faculty_name": fac.name,
            "department": dept.dept_name if dept else "N/A",
            "title": master.title,
            "year": master.year,
            "type_name": a_type.activity_type_name,
            "award_name": child.award_name,
            "awarded_by": child.awarded_by,
            "award_date": child.award_date.strftime("%Y-%m-%d") if child.award_date else None,
            "description": child.description,
            "created_at": master.created_at.strftime("%Y-%m-%d"),
            "approval_status": master.approval_status,
            "is_active": getattr(master, "is_active", True),
            "activation_requested": getattr(master, "activation_requested", False),
            "admin_remark": master.admin_remark,
            "certificate_url": child.certificate_url
        })
    return jsonify(result)

# ---------------- PUBLIC VIEWING ----------------

@app.route("/api/public/faculty/<int:dept_id>", methods=["GET"])
def public_get_faculty_by_dept(dept_id):
    # Join Faculty with Profile and Department
    results = db.session.query(Faculty, Profile, Department).outerjoin(Profile, Faculty.faculty_id == Profile.faculty_id).join(Department, Faculty.dept_id == Department.dept_id).filter(Faculty.dept_id == dept_id).all()
    
    faculty_list = []
    for f, p, d in results:
        # Fetch badges for this faculty (Active Only)
        active_cats = [c.category_name for c in BadgeCategory.query.filter_by(is_active=True).all()]
        badges = Badge.query.filter(Badge.faculty_id == f.faculty_id, Badge.is_active == True, Badge.badge_type.in_(active_cats)).all()
        badge_list = [{
            "type": b.badge_type,
            "year": b.badge_year,
            "remarks": b.remarks
        } for b in badges]

        # Fetch latest portfolio as "certificate"
        latest_portfolio = PortfolioModel.query.filter_by(faculty_id=f.faculty_id).order_by(PortfolioModel.generated_on.desc()).first()
        portfolio_url = None
        if latest_portfolio:
            filename = latest_portfolio.portfolio_file.split('/')[-1]
            portfolio_url = f"http://localhost:5000/portfolios/{filename}"

        faculty_list.append({
            "faculty_id": f.faculty_id,
            "name": f.name,
            "designation": f.designation,
            "department": d.dept_name,
            "profile_photo": p.profile_photo if p else None,
            "badges": badge_list
        })
    return jsonify(faculty_list)

@app.route("/api/public/faculty/details/<int:faculty_id>", methods=["GET"])
def public_get_faculty_details(faculty_id):
    # Get all details including publications and activities
    f = Faculty.query.get(faculty_id)
    if not f:
        return jsonify({"message": "Faculty not found"}), 404
        
    p = Profile.query.filter_by(faculty_id=faculty_id).first()
    d = Department.query.get(f.dept_id)
    
    active_cats = [c.category_name for c in BadgeCategory.query.filter_by(is_active=True).all()]
    badges = Badge.query.filter(Badge.faculty_id == faculty_id, Badge.is_active == True, Badge.badge_type.in_(active_cats)).all()
    
    # Fetch latest portfolio as "certificate"
    latest_portfolio = PortfolioModel.query.filter_by(faculty_id=faculty_id).order_by(PortfolioModel.generated_on.desc()).first()
    portfolio_url = None
    if latest_portfolio:
        filename = latest_portfolio.portfolio_file.split('/')[-1]
        portfolio_url = f"http://localhost:5000/portfolios/{filename}"

    # Fetch publications from new Master-Child tables
    pubs_results = db.session.query(ActivityMaster, PublicationChild, ActivityType)\
        .join(PublicationChild, ActivityMaster.activity_master_id == PublicationChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id, ActivityMaster.approval_status == 'Approved', ActivityMaster.is_active == True, ActivityMaster.is_active == True).all()
    
    # Fetch activities from new Master-Child tables
    acts_results = db.session.query(ActivityMaster, ActivityChild, ActivityType)\
        .join(ActivityChild, ActivityMaster.activity_master_id == ActivityChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id, ActivityMaster.approval_status == 'Approved', ActivityMaster.is_active == True, ActivityMaster.is_active == True).all()
    
    # Fetch patents
    patents_results = db.session.query(ActivityMaster, PatentChild, ActivityType)\
        .join(PatentChild, ActivityMaster.activity_master_id == PatentChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id, ActivityMaster.approval_status == 'Approved', ActivityMaster.is_active == True, ActivityMaster.is_active == True).all()

    # Fetch achievements
    achievements_results = db.session.query(ActivityMaster, AchievementChild, ActivityType)\
        .join(AchievementChild, ActivityMaster.activity_master_id == AchievementChild.activity_master_id)\
        .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
        .filter(ActivityMaster.faculty_id == faculty_id, ActivityMaster.approval_status == 'Approved', ActivityMaster.is_active == True, ActivityMaster.is_active == True).all()

    return jsonify({
        "info": {
            "faculty_id": f.faculty_id,
            "name": f.name,
            "designation": f.designation,
            "qualification": f.qualification,
            "department": d.dept_name if d else "N/A",
            "experience": f.experience,
            "college_mail": f.college_mail,
            "status": f.status,
            "join_date": f.join_date.strftime("%Y-%m-%d") if f.join_date else None
        },
        "profile": {
            "bio": p.bio if p else "",
            "research_interest": p.research_interest if p else "",
            "profile_photo": p.profile_photo if p else ""
        },
        "badges": [{"type": b.badge_type, "year": b.badge_year} for b in badges],
        "publications": [{
            "title": master.title,
            "year": master.year,
            "type": a_type.activity_type_name,
            "link": child.publication_url,
            "authors": child.authors,
            "issn_isbn": child.issn_isbn,
            "description": child.description,
            "certificate_url": child.certificate_url
        } for master, child, a_type in pubs_results],
        "patents": [{
            "title": master.title,
            "year": master.year,
            "type": a_type.activity_type_name,
            "patent_no": child.patent_no,
            "status": child.status,
            "application_date": child.application_date.strftime("%Y-%m-%d") if child.application_date else None,
            "description": child.description,
            "certificate_url": child.certificate_url
        } for master, child, a_type in patents_results],
        "activities": [
            # Regular activities
            *[{
                "title": master.title,
                "activity_type": a_type.activity_type_name,
                "organizer": child.organizer,
                "venue": child.venue,
                "duration": child.duration,
                "year": master.year,
                "description": child.description,
                "certificate_url": child.certificate_url
            } for master, child, a_type in acts_results],
            # Achievements
            *[{
                "title": master.title,
                "activity_type": a_type.activity_type_name,
                "year": master.year,
                "award_name": child.award_name,
                "awarded_by": child.awarded_by,
                "award_date": child.award_date.strftime("%Y-%m-%d") if child.award_date else None,
                "description": child.description,
                "certificate_url": child.certificate_url
            } for master, child, a_type in achievements_results]
        ]
    })

# ---------------- PREVIOUS ENDPOINT FIX ----------------
# The user had a raw SQL endpoint that was incorrect. Replacing it.

@app.route("/api/faculty/department/<int:dept_id>", methods=["GET"])
def get_faculty_by_department(dept_id):
    results = db.session.query(Faculty, Department).join(Department, Faculty.dept_id == Department.dept_id).filter(Faculty.dept_id == dept_id).all()
    
    faculty_list = []
    for f, d in results:
        faculty_list.append({
            "faculty_id": f.faculty_id,
            "name": f.name,
            "qualification": f.qualification,
            "designation": f.designation,
            "email": f.college_mail,
            "department": d.dept_name
        })

    return jsonify(faculty_list)



# ---------------- CONTRIBUTION TYPES ----------------

@app.route("/api/contribution-types", methods=["GET"])
def get_contribution_types():
    """Public/Faculty endpoint - only returns ACTIVE types"""
    types = ActivityType.query.filter_by(is_active=True).all()
    return jsonify([{
        "activity_type_id": t.activity_type_id,
        "category": t.activity_type_category,
        "name": t.activity_type_name,
        "is_active": True
    } for t in types])

@app.route("/api/admin/contribution-types", methods=["GET"])
def get_all_contribution_types_admin():
    """Admin endpoint - returns ALL types including inactive"""
    types = ActivityType.query.all()
    return jsonify([{
        "activity_type_id": t.activity_type_id,
        "category": t.activity_type_category,
        "name": t.activity_type_name,
        "is_active": t.is_active if t.is_active is not None else True
    } for t in types])

@app.route("/api/contribution-types", methods=["POST"])
def add_contribution_type():
    data = request.json
    if not data.get("category") or not data.get("name"):
        return jsonify({"message": "Category and Name are required"}), 400
    
    new_type = ActivityType(
        activity_type_category=data["category"],
        activity_type_name=data["name"],
        is_active=True
    )
    db.session.add(new_type)
    db.session.commit()
    return jsonify({"message": "Contribution type added successfully", "id": new_type.activity_type_id}), 201

@app.route("/api/contribution-types/<int:type_id>", methods=["PUT"])
def update_contribution_type(type_id):
    t = ActivityType.query.get(type_id)
    if not t:
        return jsonify({"message": "Type not found"}), 404
    
    data = request.json
    if "category" in data: t.activity_type_category = data["category"]
    if "name" in data: t.activity_type_name = data["name"]
    if "is_active" in data: t.is_active = bool(data["is_active"])
    
    db.session.commit()
    return jsonify({"message": "Contribution type updated successfully"}), 200

@app.route("/api/contribution-types/<int:type_id>/toggle-status", methods=["PATCH"])
def toggle_contribution_type_status(type_id):
    """Toggle contribution type active/inactive"""
    t = ActivityType.query.get(type_id)
    if not t:
        return jsonify({"message": "Type not found"}), 404
    try:
        current = t.is_active if t.is_active is not None else True
        t.is_active = not current
        db.session.commit()
        label = "Active" if t.is_active else "Inactive"
        return jsonify({
            "message": f"Contribution type set to {label}",
            "activity_type_id": t.activity_type_id,
            "is_active": t.is_active
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/contribution-types/<int:type_id>", methods=["DELETE"])
def delete_contribution_type(type_id):
    t = ActivityType.query.get(type_id)
    if not t:
        return jsonify({"message": "Type not found"}), 404
    
    try:
        # Check if any contributions are using this type
        contributions_count = ActivityMaster.query.filter_by(activity_type_id=type_id).count()
        
        if contributions_count > 0:
            return jsonify({
                "message": f"Cannot delete this contribution type. It is being used by {contributions_count} contribution(s). Please reassign or delete those contributions first."
            }), 400
        
        db.session.delete(t)
        db.session.commit()
        return jsonify({"message": "Contribution type deleted successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": f"Error deleting contribution type: {str(e)}"}), 500


# ---------------- FACULTY STATUS UPDATE (inline) ----------------

@app.route("/api/faculty/<int:faculty_id>/status", methods=["PATCH"])
def update_faculty_status(faculty_id):
    """Admin sets faculty status (Active / Inactive / On Leave)"""
    data = request.json
    new_status = data.get("status")
    if not new_status:
        return jsonify({"message": "Status is required"}), 400
    faculty = Faculty.query.get(faculty_id)
    if not faculty:
        return jsonify({"message": "Faculty not found"}), 404
    try:
        faculty.status = new_status
        db.session.commit()
        return jsonify({"message": f"Faculty status updated to {new_status}", "status": new_status}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500


# ---------------- FACULTY ACCOUNT UPDATES ----------------

@app.route("/api/faculty/account/update", methods=["POST"])
def update_faculty_account():
    data = request.json
    faculty_id = data.get("faculty_id")
    new_name = data.get("name")
    new_password = data.get("password")
    
    if not faculty_id:
        return jsonify({"message": "Faculty ID is required"}), 400
        
    faculty = Faculty.query.get(faculty_id)
    if not faculty:
        return jsonify({"message": "Faculty not found"}), 404
        
    # Update Name in tbl_faculty
    if new_name:
        faculty.name = new_name
        
    # Update Password in tbl_login
    if new_password:
        login_record = Login.query.filter_by(username=faculty.college_mail).first()
        if login_record:
            login_record.password = new_password
            
            # Create notification for Admin
            notif = Notification(
                sender_type="faculty",
                receiver_type="admin",
                receiver_id=0, # 0 for admin
                message=f"Faculty {faculty.name} has updated their password.",
                target_route=f"faculty_manage_{faculty.faculty_id}"
            )
            db.session.add(notif)
            
    db.session.commit()
    
    return jsonify({
        "message": "Account updated successfully",
        "name": faculty.name,
        "password": new_password if new_password else None
    }), 200
# ---------------- NOTIFICATION ROUTES ----------------

@app.route("/api/notifications/<user_type>", methods=["GET"])
def get_notifications(user_type):
    # For faculty, we need their ID, passed as query param
    # For admin, receiver_id is 0
    receiver_id = request.args.get("id", 0, type=int)
    
    notifs = Notification.query.filter_by(
        receiver_type=user_type,
        receiver_id=receiver_id
    ).order_by(Notification.created_at.desc()).all()
    
    return jsonify([{
        "id": n.notification_id,
        "message": n.message,
        "is_read": n.is_read,
        "target": n.target_route,
        "created_at": n.created_at.strftime("%Y-%m-%d %H:%M:%S")
    } for n in notifs]), 200

@app.route("/api/notifications/read/<int:notif_id>", methods=["PUT"])
def mark_notification_read(notif_id):
    notif = Notification.query.get(notif_id)
    if notif:
        notif.is_read = True
        db.session.commit()
    return jsonify({"message": "Marked as read"}), 200

@app.route("/api/notifications/count/<user_type>", methods=["GET"])
def get_unread_count(user_type):
    receiver_id = request.args.get("id", 0, type=int)
    count = Notification.query.filter_by(
        receiver_type=user_type,
        receiver_id=receiver_id,
        is_read=False
    ).count()
    return jsonify({"count": count}), 200


# ---------------- GET QR CODE ----------------
@app.route("/api/qr/<int:publication_id>", methods=["GET"])
def get_qr_code(publication_id):
    qr = FacultyQR.query.filter_by(publication_id=publication_id).first()
    if not qr:
        return jsonify({"message": "QR code not found"}), 404
    
    # Assuming qr_image in DB is 'qr_codes/filename.png', we strip 'qr_codes/' to get filename
    filename = qr.qr_image.split('/')[-1] if qr.qr_image else None
    
    qr_url = f"http://localhost:5000/qr_codes/{filename}" if filename else None

    return jsonify({
        "qr_id": qr.qr_id,
        "publication_id": qr.publication_id,
        "qr_code_value": qr.qr_code_value,
        "qr_image": qr_url,
        "created_at": qr.created_at.strftime("%Y-%m-%d %H:%M:%S")
    }), 200




# ---------------- PORTFOLIO GENERATION ----------------
from fpdf import FPDF

# Ensure portfolios directory exists
PORTFOLIO_DIR = os.path.join(os.getcwd(), 'portfolios')
if not os.path.exists(PORTFOLIO_DIR):
    os.makedirs(PORTFOLIO_DIR)


class PDF(FPDF):
    def header(self):
        pass

    def footer(self):
        self.set_y(-15)
        self.set_font('Arial', 'I', 8)
        self.set_text_color(160, 160, 160)
        self.cell(0, 10, f'Faculty Information System (FRAMES) | Page {self.page_no()}/' + '{nb}', 0, 0, 'C')

    def sidebar(self):
        self.set_fill_color(241, 245, 249) # Slate 100
        self.rect(0, 0, 70, 297, 'F')
        self.set_fill_color(30, 41, 59) # Slate 800 (Header Background)
        self.rect(0, 0, 210, 50, 'F')

    def section_header(self, title, x_pos):
        self.set_xy(x_pos, self.get_y() + 5)
        self.set_font('Arial', 'B', 12)
        self.set_text_color(30, 41, 59)
        self.cell(0, 8, title.upper(), 0, 1)
        self.set_draw_color(250, 204, 21) # Amber/Gold
        self.set_line_width(0.6)
        self.line(x_pos, self.get_y(), 200, self.get_y())
        self.ln(3)

    def draw_premium_badge(self, x, y, label):
        # A sophisticated circular badge
        self.set_fill_color(30, 41, 59) # Slate 800
        self.ellipse(x, y, 20, 20, 'F')
        
        # Gold border
        self.set_draw_color(250, 204, 21)
        self.set_line_width(0.8)
        self.ellipse(x+1, y+1, 18, 18, 'D')
        
        # Label
        self.set_font('Arial', 'B', 6)
        self.set_text_color(250, 204, 21)
        self.set_xy(x, y+7)
        self.cell(20, 6, label[:5].upper(), 0, 0, 'C')

@app.route("/api/portfolio/generate/<int:faculty_id>", methods=["POST"])
def generate_portfolio_api(faculty_id):
    try:
        faculty = Faculty.query.get(faculty_id)
        if not faculty:
            return jsonify({"message": "Faculty not found"}), 404

        dept = Department.query.get(faculty.dept_id)
        profile = Profile.query.filter_by(faculty_id=faculty_id).first()
        badges = Badge.query.filter_by(faculty_id=faculty_id).all()
        
        # Determine Pronouns
        is_male = faculty.gender == "Male"
        pronoun_subject = "He" if is_male else "She"
        pronoun_possessive = "His" if is_male else "Her"
        pronoun_subject_lower = "he" if is_male else "she"
        pronoun_possessive_lower = "his" if is_male else "her"
        publications = db.session.query(ActivityMaster, PublicationChild, ActivityType)\
            .join(PublicationChild, ActivityMaster.activity_master_id == PublicationChild.activity_master_id)\
            .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
            .filter(ActivityMaster.faculty_id == faculty_id).order_by(ActivityMaster.year.desc()).all()
            
        activities = db.session.query(ActivityMaster, ActivityChild, ActivityType)\
            .join(ActivityChild, ActivityMaster.activity_master_id == ActivityChild.activity_master_id)\
            .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
            .filter(ActivityMaster.faculty_id == faculty_id).order_by(ActivityMaster.year.desc()).all()
            
        patents = db.session.query(ActivityMaster, PatentChild, ActivityType)\
            .join(PatentChild, ActivityMaster.activity_master_id == PatentChild.activity_master_id)\
            .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
            .filter(ActivityMaster.faculty_id == faculty_id).all()
            
        achievements = db.session.query(ActivityMaster, AchievementChild, ActivityType)\
            .join(AchievementChild, ActivityMaster.activity_master_id == AchievementChild.activity_master_id)\
            .join(ActivityType, ActivityMaster.activity_type_id == ActivityType.activity_type_id)\
            .filter(ActivityMaster.faculty_id == faculty_id).order_by(ActivityMaster.year.desc()).all()

        timeline_entries = Timeline.query.filter_by(faculty_id=faculty_id).order_by(Timeline.year.asc()).all()

        pdf = PDF()
        pdf.alias_nb_pages()
        pdf.add_page()
        pdf.sidebar()

        # --- HEADER BANNER ---
        pdf.set_xy(75, 12)
        pdf.set_font('Arial', 'B', 24)
        pdf.set_text_color(255, 255, 255)
        pdf.cell(0, 10, faculty.name.upper(), 0, 1)
        
        pdf.set_xy(75, 22)
        pdf.set_font('Arial', '', 12)
        pdf.set_text_color(250, 204, 21) # Gold Accent
        pdf.cell(0, 10, f"{faculty.designation} | Dept. of {dept.dept_name if dept else 'N/A'}", 0, 1)

        # --- LEFT SIDEBAR CONTENT ---
        # Profile Photo
        img_x, img_y, img_w = 15, 8, 40
        if profile and profile.profile_photo:
            try:
                filename = profile.profile_photo.split('/')[-1]
                local_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
                if os.path.exists(local_path):
                    # Use h=img_w to force it to fit a square box
                    pdf.image(local_path, x=img_x, y=img_y, w=img_w, h=img_w)
                    pdf.set_draw_color(250, 204, 21)
                    pdf.set_line_width(1.2)
                    pdf.rect(img_x, img_y, img_w, img_w)
            except: pass
        else:
            pdf.set_fill_color(200, 200, 200)
            pdf.rect(img_x, img_y, img_w, img_w, 'F')
            pdf.set_xy(img_x, img_y + 15)
            pdf.set_font('Arial', 'B', 20)
            pdf.cell(img_w, 10, faculty.name[0], 0, 0, 'C')

        # Sidebar Details
        pdf.set_xy(10, 55)
        def sidebar_block(title, content):
            pdf.set_x(10)
            pdf.set_font('Arial', 'B', 10)
            pdf.set_text_color(30, 41, 59)
            pdf.cell(50, 6, title.upper(), 0, 1)
            pdf.set_draw_color(200, 200, 200)
            pdf.line(10, pdf.get_y(), 60, pdf.get_y())
            pdf.ln(2)
            pdf.set_x(10)
            pdf.set_font('Arial', '', 9)
            pdf.set_text_color(71, 85, 105) # Slate 600
            pdf.multi_cell(50, 4, content)
            pdf.ln(5)

        sidebar_block("Contact", f"Email:\n{faculty.college_mail}\n\nExperience:\n{faculty.experience} Years\n\nJoined:\n{faculty.join_date}")
        sidebar_block("Qualification", faculty.qualification)
        
        # Sidebar Recognition (Simple Text)
        if badges:
            pdf.set_x(10)
            pdf.set_font('Arial', 'B', 10)
            pdf.set_text_color(30, 41, 59)
            pdf.cell(50, 6, "HONORS", 0, 1)
            pdf.ln(1)
            pdf.set_x(10)
            pdf.set_font('Arial', 'I', 8)
            pdf.set_text_color(250, 204, 21) # Gold Accent
            pdf.multi_cell(50, 4, f"{badges[0].badge_type} ({badges[0].badge_year})")

        # --- MAIN VIEW (Right Column) ---
        pdf.set_y(55)
        
        if profile and profile.bio:
            # Handle pronoun replacement in bio
            enhanced_bio = profile.bio.replace("They ", pronoun_subject + " ").replace(" they ", " " + pronoun_subject_lower + " ")
            enhanced_bio = enhanced_bio.replace("Their ", pronoun_possessive + " ").replace(" their ", " " + pronoun_possessive_lower + " ")
            enhanced_bio = enhanced_bio.replace("Them ", pronoun_subject + " ").replace(" them ", " " + pronoun_subject_lower + " ")

            pdf.section_header("Professional Biography", 75)
            pdf.set_x(75)
            pdf.set_font('Arial', '', 10)
            pdf.set_text_color(30, 41, 59)
            pdf.multi_cell(0, 5, enhanced_bio)

        if profile and profile.research_interest:
            pdf.section_header("Research Interests", 75)
            pdf.set_x(75)
            pdf.set_font('Arial', 'I', 10)
            pdf.set_text_color(71, 85, 105)
            pdf.multi_cell(0, 5, profile.research_interest)

        if publications:
            pdf.section_header("Major Publications", 75)
            for master, child, atype in publications:
                pdf.set_x(75)
                pdf.set_font('Arial', 'B', 10)
                pdf.set_text_color(0, 0, 0)
                pdf.multi_cell(0, 5, f"{master.title} ({master.year})")
                pdf.set_x(75)
                pdf.set_font('Arial', '', 9)
                pdf.set_text_color(100, 100, 100)
                pdf.multi_cell(0, 4, f"{child.journal_or_conference} | {atype.activity_type_name}")
                pdf.ln(2)

        if patents:
            pdf.section_header("Patents", 75)
            for master, child, atype in patents:
                pdf.set_x(75)
                pdf.set_font('Arial', 'B', 10)
                pdf.multi_cell(0, 5, master.title)
                pdf.set_x(75)
                pdf.set_font('Arial', '', 9)
                pdf.multi_cell(0, 4, f"Patent No: {child.patent_no} | {child.status}")
                pdf.ln(2)

        if achievements:
            pdf.section_header("Recognition & Awards", 75)
            for master, child, atype in achievements:
                pdf.set_x(75)
                pdf.set_font('Arial', 'B', 10)
                pdf.multi_cell(0, 5, f"{child.award_name} ({master.year})")
                pdf.set_x(75)
                pdf.set_font('Arial', '', 9)
                pdf.multi_cell(0, 4, f"Awarded By: {child.awarded_by} on {child.award_date}")
                pdf.ln(2)

        if badges:
            pdf.section_header("Achievements & Recognition", 75)
            pdf.set_font('Arial', '', 10)
            pdf.set_text_color(30, 41, 59)
            for b in badges:
                pdf.set_x(75)
                text = f"{pronoun_subject} was recognized as '{b.badge_type}'"
                if b.badge_year: text += f" in {b.badge_year}"
                if b.remarks: text += f" for {b.remarks}"
                pdf.multi_cell(0, 5, text + ".")
                pdf.ln(2)

        if timeline_entries:
            pdf.section_header("Journey Milestones", 75)
            for entry in timeline_entries:
                pdf.set_x(75)
                pdf.set_font('Arial', 'B', 10)
                pdf.set_text_color(30, 41, 59)
                pdf.cell(15, 6, str(entry.year), 0, 0)
                pdf.set_font('Arial', 'B', 10)
                pdf.set_text_color(0, 0, 0)
                pdf.cell(0, 6, entry.event_title, 0, 1)
                
                pdf.set_x(90)
                pdf.set_font('Arial', '', 9)
                pdf.set_text_color(100, 100, 100)
                pdf.multi_cell(0, 4, entry.description)
                pdf.ln(2)

        # Generate filename
        timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
        clean_name = "".join([c for c in faculty.name if c.isalnum()])
        filename = f"{clean_name}_Portfolio_{timestamp}.pdf"
        filepath = os.path.join(PORTFOLIO_DIR, filename)
        pdf.output(filepath)

        # Save record
        portfolio_record = PortfolioModel(
            faculty_id=faculty_id,
            generated_on=datetime.utcnow(),
            portfolio_file=f"portfolios/{filename}"
        )
        db.session.add(portfolio_record)
        db.session.commit()

        return jsonify({
            "message": "Portfolio generated successfully",
            "url": f"http://localhost:5000/portfolios/{filename}",
            "filename": filename
        }), 201

    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"message": f"Error: {str(e)}"}), 500


@app.route("/api/portfolio/list/<int:faculty_id>", methods=["GET"])
def get_faculty_portfolios(faculty_id):
    try:
        portfolios = PortfolioModel.query.filter_by(faculty_id=faculty_id)\
            .order_by(PortfolioModel.generated_on.desc()).all()
        
        result = []
        for p in portfolios:
            # Check if file still exists
            filename = p.portfolio_file.split('/')[-1]
            # We assume it exists if it's in DB, but good to check or just serve link
            result.append({
                "portfolio_id": p.portfolio_id,
                "generated_on": p.generated_on.strftime("%d %b %Y, %I:%M %p"), # Format: 17 Feb 2026, 01:30 PM
                "url": f"http://localhost:5000/portfolios/{filename}",
                "filename": filename
            })
            
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"message": str(e)}), 500




@app.route("/api/admin/portfolios", methods=["GET"])
def get_all_latest_portfolios():
    try:
        # 1. Get List of Faculty IDs
        faculty_ids = db.session.query(Faculty.faculty_id).all()
        faculty_ids = [f[0] for f in faculty_ids]
        
        output = []
        
        # 2. For each faculty, get the latest portfolio
        # This is safer than complex joins if not familiar with specific SQL dialect limitations in SQLAlchemy
        # performance is not critical here as faculty count is low. If it grows large, we can optimize.
        
        for fid in faculty_ids:
            latest_portfolio = PortfolioModel.query.filter_by(faculty_id=fid).order_by(PortfolioModel.generated_on.desc()).first()
            
            if latest_portfolio:
                faculty = Faculty.query.get(fid)
                dept = Department.query.get(faculty.dept_id) if faculty.dept_id else None
                
                filename = latest_portfolio.portfolio_file.split('/')[-1]
                
                output.append({
                    "portfolio_id": latest_portfolio.portfolio_id,
                    "faculty_name": faculty.name,
                    "department": dept.dept_name if dept else "Unknown",
                    "generated_on": latest_portfolio.generated_on.strftime("%d %b %Y, %I:%M %p"),
                    "url": f"http://localhost:5000/portfolios/{filename}",
                    "filename": filename
                })
        
        # Sort by generated_on desc
        output.sort(key=lambda x: datetime.strptime(x["generated_on"], "%d %b %Y, %I:%M %p"), reverse=True)
        
        return jsonify(output), 200
    except Exception as e:
        return jsonify({"message": str(e)}), 500

# ---------------- BADGE CATEGORIES ----------------
@app.route("/api/badge-categories", methods=["GET"])
def get_badge_categories():
    # If a 'public' query param is passed, only return active ones
    is_public = request.args.get('public', 'false').lower() == 'true'
    if is_public:
        categories = BadgeCategory.query.filter_by(is_active=True).all()
    else:
        categories = BadgeCategory.query.all()
    return jsonify([{
        "category_id": c.category_id, 
        "category_name": c.category_name, 
        "description": c.description,
        "is_active": c.is_active
    } for c in categories])

@app.route("/api/badge-categories", methods=["POST"])
def add_badge_category():
    try:
        data = request.json
        cat = BadgeCategory(
            category_name=data["category_name"], 
            description=data.get("description", ""),
            is_active=True
        )
        db.session.add(cat)
        db.session.commit()
        return jsonify({"message": "Category added"}), 201
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@app.route("/api/badge-categories/<int:id>", methods=["PUT"])
def update_badge_category(id):
    try:
        data = request.json
        cat = BadgeCategory.query.get(id)
        if not cat: return jsonify({"message": "Not found"}), 404
        
        old_name = cat.category_name
        new_name = data.get("category_name", old_name)
        
        cat.category_name = new_name
        cat.description = data.get("description", cat.description)
        if "is_active" in data:
            cat.is_active = data["is_active"]
        
        # If category name changed, update all badges of this type
        if new_name != old_name:
            Badge.query.filter_by(badge_type=old_name).update({"badge_type": new_name})
            
        db.session.commit()
        return jsonify({"message": "Category updated"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/badge-categories/<int:id>/toggle-status", methods=["PATCH"])
def toggle_badge_category_status(id):
    cat = BadgeCategory.query.get(id)
    if not cat: return jsonify({"message": "Not found"}), 404
    try:
        cat.is_active = not cat.is_active
        db.session.commit()
        return jsonify({"message": f"Category set to {'Active' if cat.is_active else 'Inactive'}", "is_active": cat.is_active}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/badge-categories/<int:id>", methods=["DELETE"])
def delete_badge_category(id):
    cat = BadgeCategory.query.get(id)
    if not cat: return jsonify({"message": "Not found"}), 404
    db.session.delete(cat)
    db.session.commit()
    return jsonify({"message": "Category removed"}), 200

# ---------------- FACULTY BADGES ----------------
@app.route("/api/badges", methods=["GET"])
def get_all_badges():
    # Admin View: Show everything
    results = db.session.query(Badge, Faculty, Department).join(Faculty, Badge.faculty_id == Faculty.faculty_id).outerjoin(Department, Faculty.dept_id == Department.dept_id).all()
    output = []
    for badge, faculty, dept in results:
        output.append({
            "badge_id": badge.badge_id,
            "faculty_id": badge.faculty_id,
            "faculty_name": faculty.name,
            "department": dept.dept_name if dept else "N/A",
            "badge_type": badge.badge_type,
            "badge_year": badge.badge_year,
            "remarks": badge.remarks,
            "is_manual": badge.is_manual,
            "is_active": badge.is_active
        })
    return jsonify(output)

@app.route("/api/badges/<int:faculty_id>", methods=["GET"])
def get_badges_by_faculty_route(faculty_id):
    # Public/Faculty View: Only show active badges from active categories
    is_public = request.args.get('public', 'false').lower() == 'true'
    
    query = db.session.query(Badge).filter(Badge.faculty_id == faculty_id)
    
    if is_public:
        # Filter: Badge must be active AND Category must be active
        active_category_names = [c.category_name for c in BadgeCategory.query.filter_by(is_active=True).all()]
        query = query.filter(Badge.is_active == True, Badge.badge_type.in_(active_category_names))
    
    badges = query.all()
    return jsonify([{
        "badge_id": b.badge_id, 
        "badge_type": b.badge_type, 
        "badge_year": b.badge_year, 
        "remarks": b.remarks,
        "is_active": b.is_active
    } for b in badges])

@app.route("/api/badges", methods=["POST"])
def assign_badge():
    try:
        data = request.json
        badge = Badge(
            faculty_id=data["faculty_id"],
            badge_type=data["badge_type"],
            badge_year=data.get("badge_year"),
            remarks=data.get("remarks"),
            is_manual=True,
            is_active=True
        )
        db.session.add(badge)
        db.session.commit()
        return jsonify({"message": "Badge assigned"}), 201
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@app.route("/api/badges/<int:badge_id>", methods=["PUT"])
def update_badge(badge_id):
    data = request.json
    badge = Badge.query.get(badge_id)
    if not badge: return jsonify({"message": "Not found"}), 404
    badge.badge_type = data.get("badge_type", badge.badge_type)
    badge.badge_year = data.get("badge_year", badge.badge_year)
    badge.remarks = data.get("remarks", badge.remarks)
    if "is_active" in data:
        badge.is_active = data["is_active"]
    badge.is_manual = True
    db.session.commit()
    return jsonify({"message": "Updated"}), 200

@app.route("/api/badges/<int:id>/toggle-status", methods=["PATCH"])
def toggle_badge_status(id):
    badge = Badge.query.get(id)
    if not badge: return jsonify({"message": "Not found"}), 404
    try:
        badge.is_active = not badge.is_active
        
        # Send notification to faculty if made inactive
        if not badge.is_active:
            notif = Notification(
                sender_type="admin",
                receiver_type="faculty",
                receiver_id=badge.faculty_id,
                message=f"Your achievement badge '{badge.badge_type}' ({badge.badge_year}) has been made inactive by the admin.",
                target_route="/faculty/dashboard"
            )
            db.session.add(notif)
            
        db.session.commit()
        return jsonify({"message": f"Badge set to {'Active' if badge.is_active else 'Inactive'}", "is_active": badge.is_active}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/badges/<int:badge_id>", methods=["DELETE"])
def remove_badge(badge_id):
    badge = Badge.query.get(badge_id)
    if not badge: return jsonify({"message": "Not found"}), 404
    db.session.delete(badge)
    db.session.commit()
    return jsonify({"message": "Removed"}), 200


@app.route("/api/badges/recalculate", methods=["POST"])
def recalculate_badges_api():
    try:
        from calculate_badges import calculate_and_assign_badges
        calculate_and_assign_badges()
        return jsonify({"message": "Badges recalculated successfully"}), 200
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"message": str(e)}), 500

# ---------------- ADMIN APPROVAL ENDPOINTS ----------------

@app.route("/api/admin/approve-contribution", methods=["POST"])
def admin_approve_contribution():
    try:
        data = request.json
        master_id = data.get("master_id")
        status = data.get("status") # 'Approved' or 'Rejected'
        remark = data.get("remark", "")
        
        master = ActivityMaster.query.get(master_id)
        if not master:
            return jsonify({"message": "Contribution not found"}), 404
            
        # Prevent changing status if already approved
        if master.approval_status == 'Approved' and status != 'Approved':
            return jsonify({"message": "Once approved, a contribution cannot be rejected or put back to pending."}), 400
            
        master.approval_status = status
        master.admin_remark = remark
        
        # Determine category from activity type
        act_type = ActivityType.query.get(master.activity_type_id)
        category = "activity"
        if act_type:
            cat = act_type.activity_type_category.lower()
            if "publication" in cat:
                category = "publication"
            elif "patent" in cat:
                category = "patent"
            elif "achievement" in cat:
                category = "achievement"
        
        # Notify Faculty
        notif = Notification(
            sender_type="admin",
            receiver_type="faculty",
            receiver_id=master.faculty_id,
            message=f"Your contribution '{master.title}' has been {status.lower()} by the admin." + (f" Remark: {remark}" if remark else ""),
            target_route=f"contribution_view_{category}_{master_id}"
        )
        db.session.add(notif)
        db.session.commit()
        
        return jsonify({"message": f"Contribution {status.lower()} successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/admin/contributions/<int:id>", methods=["DELETE"])
def admin_delete_contribution(id):
    try:
        master = ActivityMaster.query.get(id)
        if not master:
            return jsonify({"message": "Not found"}), 404
        
        # Delete children based on type
        # (Assuming cascading delete is not fully configured or to be safe)
        PublicationChild.query.filter_by(activity_master_id=id).delete()
        ActivityChild.query.filter_by(activity_master_id=id).delete()
        PatentChild.query.filter_by(activity_master_id=id).delete()
        AchievementChild.query.filter_by(activity_master_id=id).delete()
        
        db.session.delete(master)
        db.session.commit()

        # Trigger badge recalculation
        try:
            from calculate_badges import calculate_and_assign_badges
            calculate_and_assign_badges()
        except: pass

        return jsonify({"message": "Contribution deleted"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/admin/contributions/<int:id>/toggle-status", methods=["PATCH"])
@app.route("/api/contributions/<int:id>/toggle-status", methods=["PATCH"])
def toggle_contribution_status(id):
    """Toggle contribution active/inactive status"""
    master = ActivityMaster.query.get(id)
    if not master:
        return jsonify({"message": "Contribution not found"}), 404
    
    try:
        current_status = getattr(master, 'is_active', True)
        if current_status is None:
            current_status = True
        master.is_active = not current_status
        
        # If set to active, clear request
        if master.is_active:
            master.activation_requested = False
            
        db.session.commit()
        status_label = "Active" if master.is_active else "Inactive"
        return jsonify({
            "message": f"Contribution set to {status_label}",
            "activity_master_id": master.activity_master_id,
            "is_active": master.is_active,
            "activation_requested": getattr(master, "activation_requested", False)
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/timeline/<int:id>/toggle-status", methods=["PATCH"])
def toggle_timeline_status(id):
    """Toggle timeline/milestone active/inactive status"""
    entry = Timeline.query.get(id)
    if not entry:
        return jsonify({"message": "Milestone not found"}), 404
    
    try:
        data = request.json or {}
        role = data.get("role") # 'admin' or 'faculty'
        
        current_status = getattr(entry, 'is_active', True)
        if current_status is None: current_status = True
        
        new_status = not current_status
        entry.is_active = new_status
        
        # If deactivating as admin, track it
        if not new_status and role == 'admin':
            entry.deactivated_by_admin = True
        elif new_status: # Activating
            entry.deactivated_by_admin = False
            entry.activation_requested = False
            
        db.session.commit()
        status_label = "Active" if entry.is_active else "Inactive"
        return jsonify({
            "message": f"Milestone set to {status_label}",
            "timeline_id": entry.timeline_id,
            "is_active": entry.is_active,
            "activation_requested": getattr(entry, "activation_requested", False)
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/contributions/<int:id>/request-activation", methods=["POST"])
def request_contribution_activation(id):
    master = ActivityMaster.query.get(id)
    if not master:
        return jsonify({"message": "Not found"}), 404
    master.activation_requested = True
    db.session.commit()
    return jsonify({"message": "Activation request sent"}), 200

@app.route("/api/timeline/<int:id>/request-activation", methods=["POST"])
def request_timeline_activation(id):
    entry = Timeline.query.get(id)
    if not entry:
        return jsonify({"message": "Not found"}), 404
    entry.activation_requested = True
    db.session.commit()
    return jsonify({"message": "Activation request sent"}), 200

@app.route("/api/admin/approve-timeline", methods=["POST"])
def approve_timeline():
    try:
        data = request.json
        timeline_id = data.get("timeline_id")
        status = data.get("status") # 'Approved' or 'Rejected'
        remark = data.get("remark", "")
        
        entry = Timeline.query.get(timeline_id)
        if not entry:
            return jsonify({"message": "Timeline entry not found"}), 404
            
        # Prevent changing status if already approved
        if entry.approval_status == 'Approved' and status != 'Approved':
            return jsonify({"message": "Once approved, a timeline event cannot be rejected or put back to pending."}), 400
            
        entry.approval_status = status
        entry.admin_remark = remark
        
        # Notify Faculty
        notif = Notification(
            sender_type="admin",
            receiver_type="faculty",
            receiver_id=entry.faculty_id,
            message=f"Your timeline event '{entry.event_title}' has been {status.lower()}. {f'Remark: {remark}' if remark else ''}",
            target_route="/faculty/dashboard"
        )
        db.session.add(notif)
        db.session.commit()
        
        return jsonify({"message": f"Timeline event {status.lower()} successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

# ---------------- ADMIN REMARK ROUTES ----------------

@app.route("/api/contribution/remark", methods=["POST"])
def add_contribution_remark():
    """Admin adds/updates remark on a contribution"""
    try:
        data = request.json
        master_id = data.get("activity_master_id")
        remark = data.get("remark")
        approval_status = data.get("approval_status", "Pending")
        
        if not master_id:
            return jsonify({"message": "Activity master ID is required"}), 400
            
        master = ActivityMaster.query.get(master_id)
        if not master:
            return jsonify({"message": "Contribution not found"}), 404

        # Prevent changing status if already approved
        if master.approval_status == 'Approved' and approval_status != 'Approved':
            return jsonify({"message": "Once approved, a contribution cannot be rejected or put back to pending status."}), 400
            
        master.admin_remark = remark
        master.approval_status = approval_status
        
        # Notify faculty about the remark
        faculty = Faculty.query.get(master.faculty_id)
        if faculty:
            notif = Notification(
                sender_type="admin",
                receiver_type="faculty",
                receiver_id=faculty.faculty_id,
                message=f"Admin has added a remark on your contribution: {master.title}",
                target_route=f"contribution_view_{master_id}"
            )
            db.session.add(notif)
        
        db.session.commit()
        return jsonify({"message": "Remark added successfully"}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 500

@app.route("/api/contribution/remark/<int:master_id>", methods=["GET"])
def get_contribution_remark(master_id):
    """Get remark for a specific contribution"""
    master = ActivityMaster.query.get(master_id)
    if not master:
        return jsonify({"message": "Contribution not found"}), 404
        
    return jsonify({
        "admin_remark": master.admin_remark,
        "approval_status": master.approval_status,
        "is_active": getattr(master, "is_active", True),
        "activation_requested": getattr(master, "activation_requested", False)
    }), 200

if __name__ == "__main__":
    app.run(debug=True)
    