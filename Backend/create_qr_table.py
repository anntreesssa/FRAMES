
import os
import sys
from app import app, db
from models import FacultyQR
from datetime import datetime

# Path to qr_codes directory
QR_CODES_DIR = os.path.join(os.path.dirname(__file__), 'qr_codes')

def run():
    with app.app_context():
        # Create table if not exists
        db.create_all()
        print("Ensured tables exist.")

        # Check existing data
        if not os.path.exists(QR_CODES_DIR):
            print(f"Directory {QR_CODES_DIR} not found.")
            return

        files = os.listdir(QR_CODES_DIR)
        print(f"Found {len(files)} files in {QR_CODES_DIR}")

        new_entries = 0
        for filename in files:
            if filename.startswith('publication_') and filename.endswith('.png'):
                try:
                    # Extract ID from filename: publication_1.png -> 1
                    pub_id_str = filename.replace('publication_', '').replace('.png', '')
                    pub_id = int(pub_id_str)
                    
                    # Check if already exists in DB
                    existing = FacultyQR.query.filter_by(publication_id=pub_id).first()
                    if existing:
                        print(f"QR for publication {pub_id} already exists (ID: {existing.qr_id}). Skipping.")
                        continue
                    
                    # Check if publication exists in master table to avoid FK error
                    # We can't easily check without importing ActivityMaster, but try/except block handles it if Commit fails
                    # actually let's just try to insert.
                    
                    # Create new entry
                    # Assuming qr_code_value is something like url to view publication
                    qr_val = f"http://localhost:3000/view-publication/{pub_id}"
                    
                    new_qr = FacultyQR(
                        publication_id=pub_id,
                        qr_code_value=qr_val,
                        qr_image=f"qr_codes/{filename}",
                        created_at=datetime.utcnow()
                    )
                    db.session.add(new_qr)
                    new_entries += 1
                    print(f"queuing QR for publication {pub_id}")
                    
                except ValueError:
                    print(f"Skipping file {filename}: invalid ID format")
                except Exception as e:
                    print(f"Error processing {filename}: {str(e)}")

        if new_entries > 0:
            try:
                db.session.commit()
                print(f"Successfully added {new_entries} QR records.")
            except Exception as e:
                db.session.rollback()
                print(f"Failed to commit changes: {e}")
        else:
            print("No new QR records to add.")

if __name__ == "__main__":
    run()
