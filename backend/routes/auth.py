from flask import Blueprint, request, jsonify
from middleware.auth_middleware import _extract_token_from_request
import os
import jwt
from jwt import ExpiredSignatureError, InvalidTokenError
from dotenv import load_dotenv

load_dotenv()
JWT_SECRET = os.getenv("JWT_SECRET") or os.getenv("SECRET_KEY") or "change_me"
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM") or "HS256"

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

@auth_bp.route("/verify", methods=["GET", "OPTIONS"])
def verify_token_route():
    token = _extract_token_from_request(request)
    if not token:
        return jsonify({"ok": False, "message": "No token provided"}), 401

    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        # Optionally fetch fresh user data from DB here using payload['sub'] or payload['email']
        return jsonify({"ok": True, "message": "Token valid", "payload": payload}), 200
    except ExpiredSignatureError:
        return jsonify({"ok": False, "message": "Token expired"}), 401
    except InvalidTokenError:
        return jsonify({"ok": False, "message": "Token invalid"}), 401
    except Exception as e:
        return jsonify({"ok": False, "message": "Token verification error", "error": str(e)}), 400
