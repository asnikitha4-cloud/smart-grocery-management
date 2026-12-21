import re
import uuid
from datetime import datetime, timezone

from flask import Blueprint, current_app, jsonify, request, session
from werkzeug.security import generate_password_hash, check_password_hash

from app.database import get_db


customers_bp = Blueprint('customers', __name__)


def get_user_response(user):
    return {
        'id': user['id'],
        'full_name': user['full_name'],
        'email': user['email'],
        'phone': user['phone'],
    }


def validate_session_config():
    if not current_app.config.get('SECRET_KEY'):
        return jsonify({
            'error': 'session_not_configured',
            'message': 'Backend SECRET_KEY is not configured.'
        }), 503
    return None


@customers_bp.post('/auth/register')
def register_customer():
    config_error = validate_session_config()
    if config_error:
        return config_error

    data = request.get_json(silent=True) or {}

    full_name = str(data.get('full_name', '')).strip()
    email = str(data.get('email', '')).strip().lower()
    phone = str(data.get('phone', '')).strip()
    password = data.get('password', '')

    if not full_name or len(full_name) < 2:
        return jsonify({'error': 'Enter a valid full name.'}), 400

    if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email):
        return jsonify({'error': 'Enter a valid email address.'}), 400

    if len(phone) > 20:
        return jsonify({'error': 'Phone number is too long.'}), 400

    if not isinstance(password, str) or len(password) < 8:
        return jsonify({'error': 'Password must contain at least 8 characters.'}), 400

    if not re.search(r'[A-Za-z]', password) or not re.search(r'\d', password):
        return jsonify({'error': 'Password must contain letters and numbers.'}), 400

    now = datetime.now(timezone.utc).isoformat()
    user_id = str(uuid.uuid4())
    password_hash = generate_password_hash(password)

    db = get_db()

    try:
        db.execute(
            '''
            INSERT INTO users (
                id, full_name, email, phone, password_hash, created_at, updated_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ''',
            (user_id, full_name, email, phone, password_hash, now, now)
        )
    except Exception as error:
        if 'UNIQUE constraint failed' in str(error):
            return jsonify({'error': 'An account with this email already exists.'}), 409
        raise

    user = db.execute(
        'SELECT id, full_name, email, phone FROM users WHERE id = ?',
        (user_id,)
    ).fetchone()

    session.clear()
    session['user_id'] = user_id

    return jsonify({
        'message': 'Account created successfully.',
        'user': get_user_response(user)
    }), 201


@customers_bp.post('/auth/login')
def login_customer():
    config_error = validate_session_config()
    if config_error:
        return config_error

    data = request.get_json(silent=True) or {}

    email = str(data.get('email', '')).strip().lower()
    password = data.get('password', '')

    if not email or not isinstance(password, str) or not password:
        return jsonify({'error': 'Email and password are required.'}), 400

    db = get_db()
    user = db.execute(
        'SELECT * FROM users WHERE email = ?',
        (email,)
    ).fetchone()

    if not user or not check_password_hash(user['password_hash'], password):
        return jsonify({'error': 'Invalid email or password.'}), 401

    session.clear()
    session['user_id'] = user['id']

    return jsonify({
        'message': 'Login successful.',
        'user': get_user_response(user)
    }), 200


@customers_bp.get('/auth/me')
def current_customer():
    config_error = validate_session_config()
    if config_error:
        return config_error

    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Login required.'}), 401

    user = get_db().execute(
        'SELECT id, full_name, email, phone FROM users WHERE id = ?',
        (user_id,)
    ).fetchone()

    if not user:
        session.clear()
        return jsonify({'error': 'User account not found.'}), 401

    return jsonify({'user': get_user_response(user)}), 200


@customers_bp.post('/auth/logout')
def logout_customer():
    session.clear()
    return jsonify({'message': 'Logged out successfully.'}), 200
