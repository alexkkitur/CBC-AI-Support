#!/usr/bin/env python3

import pyotp
import qrcode
import io
import base64

def test_simple_2fa():
    print("Testing simple 2FA functionality...")
    
    try:
        # Test secret generation
        print("1. Testing secret generation...")
        secret = pyotp.random_base32()
        print(f"   Secret generated: {secret}")
        
        # Test QR code generation
        print("2. Testing QR code generation...")
        totp_uri = pyotp.totp.TOTP(secret).provisioning_uri(
            name="test@example.com",
            issuer_name="CBC AI Support"
        )
        print(f"   TOTP URI: {totp_uri}")
        
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(totp_uri)
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Convert to base64
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        img_str = base64.b64encode(buffer.getvalue()).decode()
        qr_code = f"data:image/png;base64,{img_str}"
        
        print(f"   QR code generated: {len(qr_code)} characters")
        print(f"   QR code starts with: {qr_code[:50]}...")
        
        # Test TOTP verification
        print("3. Testing TOTP verification...")
        totp = pyotp.TOTP(secret)
        current_code = totp.now()
        print(f"   Current TOTP code: {current_code}")
        
        # Verify the code
        is_valid = totp.verify(current_code)
        print(f"   Code verification: {'✅ Valid' if is_valid else '❌ Invalid'}")
        
        print("\n✅ All simple 2FA tests passed!")
        return True
        
    except Exception as e:
        print(f"❌ Simple 2FA test failed: {e}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    test_simple_2fa()