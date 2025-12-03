import pyotp
import qrcode
import io
import base64
import secrets

class Simple2FAService:
    def generate_secret(self):
        """Generate a new TOTP secret"""
        return pyotp.random_base32()
    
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
    
    def generate_backup_codes(self):
        """Generate backup codes for 2FA"""
        return [secrets.token_hex(4).upper() for _ in range(8)]
    
    def verify_totp(self, secret: str, token: str):
        """Verify TOTP token"""
        totp = pyotp.TOTP(secret)
        return totp.verify(token, valid_window=1)
    
    def setup_2fa(self, user_email: str):
        """Initialize 2FA setup"""
        secret = self.generate_secret()
        qr_code = self.generate_qr_code(user_email, secret)
        
        return {
            'success': True,
            'qr_code': qr_code,
            'secret': secret
        }