import os
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parent


class Config:
    DATABASE = os.environ.get(
        'GROCERY_DATABASE',
        str(BACKEND_DIR / 'grocery.sqlite3')
    )
    ADMIN_API_TOKEN = os.environ.get('ADMIN_API_TOKEN', '')
    SECRET_KEY = os.environ.get('SECRET_KEY', '')
    DATABASE_TIMEOUT_SECONDS = 30
    FREE_DELIVERY_THRESHOLD = 50.0
    DELIVERY_FEE = 4.99
    JSON_SORT_KEYS = False
