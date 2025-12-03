import datetime
import jwt
import secrets
import random
from werkzeug.security import generate_password_hash, check_password_hash
from config.database import db
import os
from bson import ObjectId

JWT_SECRET = os.getenv("JWT_SECRET")
if not JWT_SECRET:
    raise ValueError("JWT_SECRET environment variable must be set")

class AuthService:
    def register_user(self, data):
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        full_name = data.get('fullName', '').strip()
        user_type = data.get('userType', 'student')
        
        # Validation
        if not email or not password or not full_name:
            return {'error': 'All fields are required'}
        
        if len(password) < 6:
            return {'error': 'Password must be at least 6 characters'}
        
        # Check if user already exists
        if db.users.find_one({'email': email}):
            return {'error': 'User already exists with this email'}
        
        # Create user
        hashed_password = generate_password_hash(password)
        user_data = {
            'email': email,
            'password': hashed_password,
            'full_name': full_name,
            'user_type': user_type,
            'created_at': datetime.datetime.utcnow(),
            'is_active': True,
            'email_verified': False,
            'xp': 0
        }
        
        result = db.users.insert_one(user_data)
        user_id = str(result.inserted_id)
        
        # Generate token
        token = self._generate_token(email, user_id)
        
        return {
            'success': True,
            'message': 'User registered successfully',
            'token': token,
            'user': {
                'id': user_id,
                'email': email,
                'full_name': full_name,
                'user_type': user_type,
                'xp': 0
            }
        }
    
    def login_user(self, data):
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        two_factor_code = data.get('twoFactorCode', '')
        
        print(f"Login attempt for email: {email}")
        
        if not email or not password:
            return {'error': 'Email and password are required'}
        
        # Find user
        user = db.users.find_one({'email': email, 'is_active': True})
        print(f"User found: {user is not None}")
        
        if not user:
            return {'error': 'Invalid email or password'}
        
        # Check password
        password_valid = check_password_hash(user['password'], password)
        print(f"Password valid: {password_valid}")
        
        if not password_valid:
            return {'error': 'Invalid email or password'}
        
        # Check if 2FA is enabled
        print(f"2FA enabled: {user.get('two_factor_enabled', False)}")
        if user.get('two_factor_enabled', False):
            if not two_factor_code:
                print("2FA required, no code provided")
                return {
                    'success': False,
                    'requires_2fa': True,
                    'message': 'Two-factor authentication required'
                }
            
            print(f"Verifying 2FA code: {two_factor_code}")
            # Verify 2FA code
            from services.simple_2fa_service import Simple2FAService
            two_factor_service = Simple2FAService()
            
            # Verify TOTP or backup code
            valid = False
            if user.get('totp_secret'):
                valid = two_factor_service.verify_totp(user['totp_secret'], two_factor_code)
                print(f"TOTP verification: {valid}")
            
            if not valid and user.get('backup_codes'):
                backup_codes = user['backup_codes']
                if two_factor_code.upper() in backup_codes:
                    valid = True
                    print("Backup code used")
                    # Remove used backup code
                    backup_codes.remove(two_factor_code.upper())
                    db.users.update_one(
                        {'_id': user['_id']},
                        {'$set': {'backup_codes': backup_codes}}
                    )
            
            if not valid:
                print("2FA verification failed")
                return {'error': 'Invalid two-factor authentication code'}
        
        # Generate token
        token = self._generate_token(email, str(user['_id']))
        
        return {
            'success': True,
            'message': 'Login successful',
            'token': token,
            'user': {
                'id': str(user['_id']),
                'email': user['email'],
                'full_name': user['full_name'],
                'user_type': user['user_type'],
                'xp': user.get('xp', 0),
                'twoFactorEnabled': user.get('two_factor_enabled', False)
            }
        }
    
    def initiate_password_reset(self, email):
        user = db.users.find_one({'email': email, 'is_active': True})
        
        if user:
            # Generate 6-digit reset token
            reset_token = str(random.randint(100000, 999999))
            expires_at = datetime.datetime.utcnow() + datetime.timedelta(hours=1)
            
            # Store reset token
            db.password_resets.update_one(
                {'email': email},
                {
                    '$set': {
                        'token': reset_token,
                        'expires_at': expires_at,
                        'used': False
                    }
                },
                upsert=True
            )
            
            return {
                'success': True,
                'message': 'Password reset instructions sent to your email',
                'reset_token': reset_token  # For development
            }
        
        # Always return success to prevent email enumeration
        return {
            'success': True,
            'message': 'If an account with that email exists, reset instructions have been sent'
        }
    
    def reset_password(self, data):
        token = data.get('token', '').strip()
        new_password = data.get('newPassword', '')
        email = data.get('email', '').strip().lower()
        
        if not token or not new_password:
            return {'error': 'Token and new password are required'}
        
        if len(new_password) < 6:
            return {'error': 'Password must be at least 6 characters'}
        
        # Find valid reset token
        reset_request = db.password_resets.find_one({
            'token': token,
            'used': False,
            'expires_at': {'$gt': datetime.datetime.utcnow()}
        })
        
        if not reset_request:
            return {'error': 'Invalid or expired reset token'}
        
        # If email is provided, verify it matches
        if email and reset_request['email'] != email:
            return {'error': 'Invalid reset token for this email'}
        
        # Update user password
        hashed_password = generate_password_hash(new_password)
        db.users.update_one(
            {'email': reset_request['email']},
            {'$set': {'password': hashed_password}}
        )
        
        # Mark token as used
        db.password_resets.update_one(
            {'token': token},
            {'$set': {'used': True}}
        )
        
        return {
            'success': True,
            'message': 'Password reset successfully'
        }
    
    def change_password(self, user_email, data):
        current_password = data.get('currentPassword', '')
        new_password = data.get('newPassword', '')
        
        if not current_password or not new_password:
            return {'error': 'Current password and new password are required'}
        
        if len(new_password) < 6:
            return {'error': 'New password must be at least 6 characters'}
        
        user = db.users.find_one({'email': user_email})
        
        # Verify current password
        if not check_password_hash(user['password'], current_password):
            return {'error': 'Current password is incorrect'}
        
        # Update password
        hashed_password = generate_password_hash(new_password)
        db.users.update_one(
            {'email': user_email},
            {'$set': {'password': hashed_password}}
        )
        
        return {
            'success': True,
            'message': 'Password changed successfully'
        }
    
    def update_profile(self, user_email, data):
        full_name = data.get('fullName', '').strip()
        
        if not full_name:
            return {'error': 'Full name is required'}
        
        # Update profile
        db.users.update_one(
            {'email': user_email},
            {'$set': {'full_name': full_name}}
        )
        
        user = db.users.find_one({'email': user_email})
        
        return {
            'success': True,
            'message': 'Profile updated successfully',
            'user': {
                'id': str(user['_id']),
                'email': user['email'],
                'full_name': full_name,
                'user_type': user['user_type']
            }
        }
    
    def verify_token(self, token):
        try:
            data = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
            user_id = data.get('user_id')
            
            if user_id:
                # Find user by user_id (preferred)
                user = db.users.find_one({'_id': ObjectId(user_id)})
            else:
                # Fallback to email for backward compatibility
                user = db.users.find_one({'email': data['email']})
            
            if user:
                return {
                    'user_id': str(user['_id']),
                    'email': user['email'],
                    'full_name': user['full_name'],
                    'user_type': user['user_type'],
                    'created_at': user.get('created_at')
                }
            return None
        except Exception as e:
            print(f"Token verification error: {e}")
            return None
    
    def _generate_token(self, email, user_id):
        token_payload = {
            'email': email,
            'user_id': user_id,  # Add user_id to payload
            'exp': datetime.datetime.utcnow() + datetime.timedelta(days=7)
        }
        token = jwt.encode(token_payload, JWT_SECRET, algorithm='HS256')
        
        if isinstance(token, bytes):
            token = token.decode('utf-8')
        
        return token