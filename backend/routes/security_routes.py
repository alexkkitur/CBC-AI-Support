from flask import Blueprint, request, jsonify, Response
from middleware.auth_middleware import token_required
from services.simple_2fa_service import Simple2FAService
from services.pdf_export import PDFExportService
from services.session_service import SessionService
import io

security_bp = Blueprint('security', __name__)
two_factor_service = Simple2FAService()
data_export_service = PDFExportService()
session_service = SessionService()

# Two-Factor Authentication Routes
@security_bp.route('/2fa/status', methods=['GET'])
@token_required
def get_2fa_status():
    try:
        current_user = request.current_user
        from config.database import db
        from bson import ObjectId
        
        user = db.users.find_one({'_id': ObjectId(current_user['user_id'])})
        enabled = user.get('two_factor_enabled', False) if user else False
        
        return jsonify({
            'success': True,
            'enabled': enabled
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@security_bp.route('/2fa/setup', methods=['POST'])
@token_required
def setup_2fa():
    try:
        current_user = request.current_user
        result = two_factor_service.setup_2fa(current_user['email'])
        
        # Store the secret temporarily in database
        from config.database import db
        from bson import ObjectId
        db.users.update_one(
            {'_id': ObjectId(current_user['user_id'])},
            {'$set': {'totp_secret_temp': result['secret']}}
        )
        return jsonify(result)
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@security_bp.route('/2fa/enable', methods=['POST'])
@token_required
def enable_2fa():
    try:
        data = request.get_json()
        code = data.get('code', '').strip()
        
        if not code:
            return jsonify({'success': False, 'error': 'Verification code is required'}), 400
        
        current_user = request.current_user
        
        from config.database import db
        from bson import ObjectId
        
        # Get user with temp secret
        user = db.users.find_one({'_id': ObjectId(current_user['user_id'])})
        if not user or 'totp_secret_temp' not in user:
            return jsonify({'success': False, 'error': 'No pending 2FA setup found'}), 400
        
        secret = user['totp_secret_temp']
        
        # Verify the code
        if not two_factor_service.verify_totp(secret, code):
            return jsonify({'success': False, 'error': 'Invalid verification code'}), 400
        
        # Generate backup codes
        backup_codes = two_factor_service.generate_backup_codes()
        
        # Enable 2FA
        db.users.update_one(
            {'_id': ObjectId(current_user['user_id'])},
            {
                '$set': {
                    'totp_secret': secret,
                    'two_factor_enabled': True,
                    'backup_codes': backup_codes
                },
                '$unset': {'totp_secret_temp': ''}
            }
        )
        
        return jsonify({
            'success': True,
            'message': '2FA enabled successfully',
            'backup_codes': backup_codes
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@security_bp.route('/2fa/disable', methods=['POST'])
@token_required
def disable_2fa():
    try:
        data = request.get_json()
        code = data.get('code', '').strip()
        
        if not code:
            return jsonify({'success': False, 'error': 'Verification code is required'}), 400
        
        current_user = request.current_user
        
        from config.database import db
        from bson import ObjectId
        
        user = db.users.find_one({'_id': ObjectId(current_user['user_id'])})
        if not user or not user.get('two_factor_enabled'):
            return jsonify({'success': False, 'error': '2FA is not enabled'}), 400
        
        # Verify TOTP or backup code
        valid = False
        if user.get('totp_secret'):
            valid = two_factor_service.verify_totp(user['totp_secret'], code)
        
        if not valid and user.get('backup_codes'):
            backup_codes = user['backup_codes']
            if code.upper() in backup_codes:
                valid = True
                # Remove used backup code
                backup_codes.remove(code.upper())
                db.users.update_one(
                    {'_id': ObjectId(current_user['user_id'])},
                    {'$set': {'backup_codes': backup_codes}}
                )
        
        if not valid:
            return jsonify({'success': False, 'error': 'Invalid verification code'}), 400
        
        # Disable 2FA
        db.users.update_one(
            {'_id': ObjectId(current_user['user_id'])},
            {
                '$unset': {
                    'totp_secret': '',
                    'backup_codes': ''
                },
                '$set': {'two_factor_enabled': False}
            }
        )
        
        return jsonify({
            'success': True,
            'message': '2FA disabled successfully'
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# Data Export Routes
@security_bp.route('/export', methods=['POST'])
@token_required
def export_data():
    try:
        data = request.get_json()
        data_types = data.get('dataTypes', [])
        format_type = data.get('format', 'json')
        
        if not data_types:
            return jsonify({'success': False, 'error': 'No data types specified'}), 400
        
        current_user = request.current_user
        result = data_export_service.export_user_data(
            current_user['user_id'], 
            data_types, 
            format_type
        )
        
        # Create file response
        if format_type == 'pdf':
            return Response(
                result['content'],
                mimetype=result['content_type'],
                headers={
                    'Content-Disposition': f'attachment; filename={result["filename"]}'
                }
            )
        else:
            return Response(
                result['content'],
                mimetype=result['content_type'],
                headers={
                    'Content-Disposition': f'attachment; filename={result["filename"]}'
                }
            )
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# Privacy Settings Routes
@security_bp.route('/privacy', methods=['GET', 'PUT'])
@token_required
def privacy_settings():
    try:
        current_user = request.current_user
        
        if request.method == 'GET':
            # Get current privacy settings
            from config.database import db
            from bson import ObjectId
            
            user = db.users.find_one({'_id': ObjectId(current_user['user_id'])})
            privacy_settings = user.get('privacy_settings', {
                'dataCollection': True,
                'analytics': True,
                'emailNotifications': True,
                'profileVisibility': False,
                'conversationHistory': True
            })
            
            return jsonify({
                'success': True,
                'settings': privacy_settings
            })
        
        elif request.method == 'PUT':
            # Update privacy settings
            data = request.get_json()
            settings = data.get('settings', {})
            
            from config.database import db
            from bson import ObjectId
            
            db.users.update_one(
                {'_id': ObjectId(current_user['user_id'])},
                {'$set': {'privacy_settings': settings}}
            )
            
            return jsonify({
                'success': True,
                'message': 'Privacy settings updated successfully'
            })
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@security_bp.route('/delete-account', methods=['DELETE'])
@token_required
def delete_account():
    try:
        current_user = request.current_user
        
        from config.database import db
        from bson import ObjectId
        
        user_id = ObjectId(current_user['user_id'])
        
        # Delete user data
        db.users.delete_one({'_id': user_id})
        db.conversations.delete_many({'user_id': str(user_id)})
        db.assignments.delete_many({'user_id': str(user_id)})
        db.analytics.delete_many({'user_id': str(user_id)})
        db.sessions.update_many(
            {'user_id': str(user_id)},
            {'$set': {'is_active': False, 'deleted': True}}
        )
        
        return jsonify({
            'success': True,
            'message': 'Account deleted successfully'
        })
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# Session Management Routes
@security_bp.route('/sessions', methods=['GET'])
@token_required
def get_sessions():
    try:
        current_user = request.current_user
        sessions = session_service.get_user_sessions(current_user['user_id'])
        
        # Mark current session
        current_session_id = getattr(request, 'session_id', None)
        for session in sessions:
            if session['id'] == current_session_id:
                session['isCurrent'] = True
                break
        
        return jsonify({
            'success': True,
            'sessions': sessions
        })
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@security_bp.route('/sessions/<session_id>', methods=['DELETE'])
@token_required
def terminate_session(session_id):
    try:
        current_user = request.current_user
        success = session_service.terminate_session(session_id, current_user['user_id'])
        
        if success:
            return jsonify({
                'success': True,
                'message': 'Session terminated successfully'
            })
        else:
            return jsonify({
                'success': False,
                'error': 'Session not found or already terminated'
            }), 404
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@security_bp.route('/sessions/terminate-all', methods=['POST'])
@token_required
def terminate_all_sessions():
    try:
        current_user = request.current_user
        current_session_id = getattr(request, 'session_id', None)
        
        count = session_service.terminate_all_other_sessions(
            current_session_id, 
            current_user['user_id']
        )
        
        return jsonify({
            'success': True,
            'message': f'{count} sessions terminated successfully'
        })
    
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500