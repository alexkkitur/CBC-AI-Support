#!/usr/bin/env python3

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from services.two_factor_service import TwoFactorService

def test_2fa():
    print("Testing 2FA service...")
    
    try:
        service = TwoFactorService()
        
        # Test secret generation
        print("1. Testing secret generation...")
        secret = service.generate_secret("test_user_id")
        print(f"   Secret generated: {secret}")
        
        # Test QR code generation
        print("2. Testing QR code generation...")
        qr_code = service.generate_qr_code("test@example.com", secret)
        print(f"   QR code generated: {len(qr_code)} characters")
        print(f"   QR code starts with: {qr_code[:50]}...")
        
        # Test backup codes
        print("3. Testing backup codes...")
        backup_codes = service.generate_backup_codes("test_user_id")
        print(f"   Backup codes generated: {len(backup_codes)} codes")
        print(f"   Sample codes: {backup_codes[:2]}")
        
        print("\n✅ All 2FA tests passed!")
        
    except Exception as e:
        print(f"❌ 2FA test failed: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_2fa()