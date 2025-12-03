import pyotp
import qrcode
import io
import base64
import secrets
from config.database import db
from bson import ObjectId

class TwoFactorService:
    def generate_secret(self, user_id: str):
        """Generate a new TOTP secret for the user"""
        secret = pyotp.random_base32()
        
        # Store the secret temporarily (not activated yet)
        db.users.update_one(
            {'_id': ObjectId(user_id)},
            {'$set': {'totp_secret_temp': secret}}
        )
        
        return secret
    
    def generate_qr_code(self, user_email: str, secret: str):
        """Generate QR code for TOTP setup"""
        totp_uri = pyotp.totp.TOTP(secret).provisioning_uri(
            name=user_email,
            issuer_name="CBC AI Support"
        )
        
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(totp_uri)
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Convert to base64
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        img_str = base64.b64encode(buffer.getvalue()).decode()
        
        return f"data:image/png;base64,{img_str}"
    
    def generate_backup_codes(self, user_id: str):
        """Generate backup codes for 2FA"""
        codes = [secrets.token_hex(4).upper() for _ in range(8)]
        
        # Store backup codes
        db.users.update_one(
            {'_id': ObjectId(user_id)},
            {'$set': {'backup_codes': codes}}
        )
        
        return codes
    
    def verify_totp(self, secret: str, token: str):
        """Verify TOTP token"""
        totp = pyotp.TOTP(secret)
        return totp.verify(token, valid_window=1)
    
    def enable_2fa(self, user_id: str, token: str):
        """Enable 2FA for user after verifying token"""
        user = db.users.find_one({'_id': ObjectId(user_id)})
        
        if not user or 'totp_secret_temp' not in user:
            return {'error': 'No pending 2FA setup found'}
        
        secret = user['totp_secret_temp']
        
        if not self.verify_totp(secret, token):
            return {'error': 'Invalid verification code'}
        
        # Generate backup codes
        backup_codes = self.generate_backup_codes(user_id)
        
        # Activate 2FA
        db.users.update_one(
            {'_id': ObjectId(user_id)},
            {
                '$set': {
                    'totp_secret': secret,
                    'two_factor_enabled': True
                },
                '$unset': {'totp_secret_temp': ''}
            }
        )
        
        return {
            'success': True,
            'message': '2FA enabled successfully',
            'backup_codes': backup_codes
        }
    
    def disable_2fa(self, user_id: str, token: str):
        """Disable 2FA for user after verifying token"""
        user = db.users.find_one({'_id': ObjectId(user_id)})
        
        if not user or not user.get('two_factor_enabled'):
            return {'error': '2FA is not enabled'}
        
        # Verify token or backup code
        if not self.verify_token_or_backup(user, token):
            return {'error': 'Invalid verification code'}
        
        # Disable 2FA
        db.users.update_one(
            {'_id': ObjectId(user_id)},
            {
                '$unset': {
                    'totp_secret': '',
                    'backup_codes': ''
                },
                '$set': {'two_factor_enabled': False}
            }
        )
        
        return {
            'success': True,
            'message': '2FA disabled successfully'
        }
    
    def verify_token_or_backup(self, user: dict, token: str):
        """Verify TOTP token or backup code"""
        # Try TOTP first
        if user.get('totp_secret'):
            if self.verify_totp(user['totp_secret'], token):
                return True
        
        # Try backup codes
        backup_codes = user.get('backup_codes', [])
        if token.upper() in backup_codes:
            # Remove used backup code
            backup_codes.remove(token.upper())
            db.users.update_one(
                {'_id': user['_id']},
                {'$set': {'backup_codes': backup_codes}}
            )
            return True
        
        return False
    
    def setup_2fa(self, user_id: str, user_email: str):
        """Initialize 2FA setup"""
        secret = self.generate_secret(user_id)
        qr_code = self.generate_qr_code(user_email, secret)
        
        return {
            'success': True,
            'qr_code': qr_code,
            'secret': secret  # For manual entry
        }
    
    def get_2fa_status(self, user_id: str):
        """Check if 2FA is enabled for user"""
        user = db.users.find_one({'_id': ObjectId(user_id)})
        return user.get('two_factor_enabled', False) if user else False