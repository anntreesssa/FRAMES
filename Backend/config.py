import os

basedir = os.path.abspath(os.path.dirname(__file__))

class Config:
    # MySQL connection for frames_db
    # Format: mysql+pymysql://username:password@localhost:3306/frames_db
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        "DATABASE_URL",
        "mysql+pymysql://root:password@localhost:3306/frames_db"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-key-change-in-production")
