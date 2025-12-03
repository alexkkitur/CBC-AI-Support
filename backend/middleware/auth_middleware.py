import os
import jwt
from jwt import ExpiredSignatureError, InvalidTokenError
from functools import wraps
from flask import request, jsonify, g
from dotenv import load_dotenv
from bson import ObjectId
from config.database import db

load_dotenv()
JWT_SECRET = os.getenv("JWT_SECRET") or os.getenv("SECRET_KEY") or "change_me"
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM") or "HS256"

def _extract_token_from_request(req):
    """Unified token extraction from header, cookies, or query params."""
    # 1) Authorization header: "Bearer <token>"
    auth = req.headers.get("Authorization") or req.headers.get("authorization")
    if auth:
        parts = auth.split()
        if len(parts) == 2 and parts[0].lower() == "bearer":
            return parts[1]
        # Accept plain token header too
        if len(parts) == 1:
            return parts[0]
    
    # 2) cookie named 'token'
    token = req.cookies.get("token")
    if token:
        return token
    
    # 3) query param (fallback)
    token = req.args.get("token")
    return token

def _get_user_from_token(token):
    """Validate token and return user data from database."""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        session_id = payload.get('session_id')
        
        if not user_id:
            return None
            
        user = db.users.find_one({'_id': ObjectId(user_id)})
        if not user:
            return None
        
        # Check if session is still active (if session_id is present)
        if session_id:
            session = db.sessions.find_one({
                'session_id': session_id,
                'user_id': user_id,
                'is_active': True
            })
            if not session:
                return None
            
        return {
            'user_id': str(user['_id']),
            'email': user['email'],
            'full_name': user.get('full_name', ''),
            'user_type': user.get('user_type', 'student'),
            'created_at': user.get('created_at'),
            'session_id': session_id
        }
    except (ExpiredSignatureError, InvalidTokenError, Exception):
        return None

def token_required(f):
    """Main authentication decorator - use this on ALL protected routes"""
    @wraps(f)
    def decorated(*args, **kwargs):
        # Allow CORS preflight requests to pass without authentication
        if request.method == 'OPTIONS':
            return ('', 200)
        token = _extract_token_from_request(request)
        
        if not token:
            return jsonify({"success": False, "message": "Token is missing"}), 401

        current_user = _get_user_from_token(token)
        if not current_user:
            return jsonify({"success": False, "message": "Invalid or expired token"}), 401

        # Store user in request context for consistent access
        request.current_user = current_user
        request.session_id = current_user.get('session_id')
        g.user = current_user

        return f(*args, **kwargs)
    return decorated

def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        # Allow CORS preflight requests to pass without authentication
        if request.method == 'OPTIONS':
            return ('', 200)
        token = _extract_token_from_request(request)
        
        if not token:
            return jsonify({"success": False, "message": "Token is missing"}), 401

        current_user = _get_user_from_token(token)
        if not current_user:
            return jsonify({"success": False, "message": "Invalid or expired token"}), 401

        # Check admin role
        if current_user.get('user_type') != 'admin':
            return jsonify({"success": False, "message": "Admin access required"}), 403

        request.current_user = current_user
        request.session_id = current_user.get('session_id')
        g.user = current_user

        return f(*args, **kwargs)
    return decorated