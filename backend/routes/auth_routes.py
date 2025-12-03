from flask import Blueprint, request, jsonify
from middleware.auth_middleware import token_required
from services.auth_service import AuthService
from services.email_service import EmailService

auth_bp = Blueprint('auth', __name__)
auth_service = AuthService()
email_service = EmailService()

# PUBLIC ROUTES (No authentication required)
@auth_bp.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'error': 'Request body must contain valid JSON'}), 400
        
        result = auth_service.register_user(data)
        
        if result.get('success'):
            email_service.send_welcome_email(
                result['user']['email'],
                result['user']['full_name'],
                result['user']['user_type']
            )
        
        return jsonify(result)
        
    except Exception as e:
        print(f"Registration error: {e}")
        return jsonify({'success': False, 'error': 'An error occurred during registration'}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'error': 'No JSON data provided'}), 400
        
        result = auth_service.login_user(data)
        return jsonify(result)
        
    except Exception as e:
        print(f"Login error: {e}")
        return jsonify({'success': False, 'error': 'An error occurred during login'}), 500

@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'error': 'No JSON data provided'}), 400
        
        email = data.get('email', '').strip().lower()
        
        if not email:
            return jsonify({'success': False, 'error': 'Email is required'}), 400
        
        result = auth_service.initiate_password_reset(email)
        
        if result.get('success') and 'reset_token' in result:
            email_service.send_password_reset_email(
                email, 
                result.get('full_name', 'User'), 
                result['reset_token']
            )
        
        return jsonify(result)
        
    except Exception as e:
        print(f"Forgot password error: {e}")
        return jsonify({'success': False, 'error': 'An error occurred while processing your request'}), 500

@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'error': 'No JSON data provided'}), 400
        
        result = auth_service.reset_password(data)
        
        if result.get('success'):
            email_service.send_password_change_confirmation(
                data.get('email', '').strip().lower(), 
                result.get('full_name', 'User')
            )
        
        return jsonify(result)
        
    except Exception as e:
        print(f"Reset password error: {e}")
        return jsonify({'success': False, 'error': 'An error occurred while resetting your password'}), 500

# PROTECTED ROUTES (Authentication required)
@auth_bp.route('/change-password', methods=['PUT', 'POST'])
@token_required
def change_password():
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'error': 'No JSON data provided'}), 400
        
        current_user = request.current_user
        result = auth_service.change_password(current_user['email'], data)
        
        if result.get('success'):
            email_service.send_password_change_confirmation(current_user['email'], current_user['full_name'])
        
        return jsonify(result)
        
    except Exception as e:
        print(f"Change password error: {e}")
        return jsonify({'success': False, 'error': 'An error occurred while changing your password'}), 500

@auth_bp.route('/profile', methods=['GET', 'PUT'])
@token_required
def profile():
    if request.method == 'GET':
        try:
            current_user = request.current_user
            print(f"📊 Profile request for user: {current_user['email']}")
            print(f"🎯 Current user XP: {current_user.get('xp', 0)}")
            
            response_data = {
                'success': True,
                'user': {
                    'user_id': current_user['user_id'],
                    'email': current_user['email'],
                    'full_name': current_user['full_name'],
                    'user_type': current_user['user_type'],
                    'xp': current_user.get('xp', 0),
                    'created_at': current_user['created_at'].isoformat() if current_user.get('created_at') else None
                }
            }
            
            print(f"📤 Sending profile response: {response_data}")
            return jsonify(response_data)
        except Exception as e:
            print(f"Profile error: {e}")
            return jsonify({'success': False, 'error': 'Failed to fetch profile'}), 500
    
    elif request.method == 'PUT':
        try:
            data = request.get_json()
            
            if not data:
                return jsonify({'success': False, 'error': 'No JSON data provided'}), 400
            
            current_user = request.current_user
            result = auth_service.update_profile(current_user['email'], data)
            
            return jsonify(result)
            
        except Exception as e:
            print(f"Update profile error: {e}")
            return jsonify({'success': False, 'error': 'Failed to update profile'}), 500

@auth_bp.route('/verify', methods=['GET'])
@token_required
def verify_token():
    """This route now properly requires authentication"""
    current_user = request.current_user
    return jsonify({
        'success': True,
        'message': 'Token is valid',
        'user': {
            'user_id': current_user['user_id'],
            'email': current_user['email'],
            'full_name': current_user['full_name'],
            'user_type': current_user['user_type']
        }
    })



@auth_bp.route('/update-profile', methods=['POST'])
@token_required
def update_profile():
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'error': 'No JSON data provided'}), 400
        
        current_user = request.current_user
        result = auth_service.update_profile(current_user['email'], data)
        
        return jsonify(result)
        
    except Exception as e:
        print(f"Update profile error: {e}")
        return jsonify({'success': False, 'error': 'Failed to update profile'}), 500