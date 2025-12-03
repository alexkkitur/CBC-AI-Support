import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
import io
import os

class EmailService:
    def __init__(self):
        self.SMTP_SERVER = os.getenv("SMTP_SERVER", "smtp.gmail.com")
        self.SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
        self.SMTP_USERNAME = os.getenv("SMTP_USERNAME", "")
        self.SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
        self.FROM_EMAIL = os.getenv("FROM_EMAIL", "noreply@cbcaisupport.com")
    
    def send_email(self, to_email, subject, body):
        """Send email using SMTP"""
        try:
            if not self.SMTP_USERNAME or not self.SMTP_PASSWORD:
                print(f"📧 Email not configured. Would send to {to_email}: {subject}")
                return True
                
            msg = MIMEMultipart()
            msg['From'] = self.FROM_EMAIL
            msg['To'] = to_email
            msg['Subject'] = subject
            
            msg.attach(MIMEText(body, 'html'))
            
            server = smtplib.SMTP(self.SMTP_SERVER, self.SMTP_PORT)
            server.starttls()
            server.login(self.SMTP_USERNAME, self.SMTP_PASSWORD)
            server.send_message(msg)
            server.quit()
            
            print(f"✅ Email sent to {to_email}")
            return True
        except Exception as e:
            print(f"❌ Email error: {e}")
            return False

    def send_email_with_attachment(self, to_email, subject, body, attachment_bytes: bytes, filename: str, mime_type: str = 'application/pdf'):
        """Send email with a binary attachment."""
        try:
            if not self.SMTP_USERNAME or not self.SMTP_PASSWORD:
                print(f"📧 Email not configured. Would send (with attachment) to {to_email}: {subject}")
                return True

            msg = MIMEMultipart()
            msg['From'] = self.FROM_EMAIL
            msg['To'] = to_email
            msg['Subject'] = subject

            msg.attach(MIMEText(body, 'html'))

            part = MIMEBase('application', 'octet-stream')
            part.set_payload(attachment_bytes)
            encoders.encode_base64(part)
            part.add_header('Content-Disposition', f'attachment; filename="{filename}"')
            msg.attach(part)

            server = smtplib.SMTP(self.SMTP_SERVER, self.SMTP_PORT)
            server.starttls()
            server.login(self.SMTP_USERNAME, self.SMTP_PASSWORD)
            server.send_message(msg)
            server.quit()

            print(f"✅ Email with attachment sent to {to_email}")
            return True
        except Exception as e:
            print(f"❌ Email attachment error: {e}")
            return False
    
    def send_welcome_email(self, email, full_name, user_type):
        subject = "Welcome to CBC AI Support!"
        body = f"""
        <h2>Welcome to CBC AI Support, {full_name}!</h2>
        <p>Your account has been successfully created as a {user_type}.</p>
        <p>You can now start using our AI-powered educational support system.</p>
        <br>
        <p><strong>Features you can enjoy:</strong></p>
        <ul>
            <li>Upload assignment images/PDFs for AI analysis</li>
            <li>Ask questions directly to our AI tutor</li>
            <li>Access your complete history</li>
            <li>Get subject-specific support</li>
            <li>Track learning progress with analytics</li>
        </ul>
        <br>
        <p>Happy learning!</p>
        <p><em>The CBC AI Support Team</em></p>
        """
        return self.send_email(email, subject, body)
    
    def send_password_reset_email(self, email, full_name, reset_token):
        subject = "Password Reset Request - CBC AI Support"
        # Use environment variable for frontend URL or default to localhost
        frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:8080')
        reset_url = f"{frontend_url}/reset-password?token={reset_token}&amp;email={email}"
        
        body = f"""
        <h2>Password Reset Request</h2>
        <p>Hello {full_name},</p>
        <p>We received a request to reset your password for your CBC AI Support account.</p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="{frontend_url}/reset-password" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Your Password</a>
        </div>
        
        <p>Your password reset code is:</p>
        <div style="text-align: center; margin: 20px 0;">
            <span style="background: #f8f9fa; border: 2px solid #007bff; padding: 15px 25px; font-size: 24px; font-weight: bold; letter-spacing: 3px; border-radius: 8px; display: inline-block;">{reset_token}</span>
        </div>
        
        <p>Enter this code in the password reset form to create a new password.</p>
        <p><strong>This code will expire in 1 hour.</strong></p>
        <br>
        <p>If you didn't request this reset, please ignore this email.</p>
        <p><em>The CBC AI Support Team</em></p>
        """
        return self.send_email(email, subject, body)
    
    def send_password_change_confirmation(self, email, full_name):
        subject = "Password Updated - CBC AI Support"
        body = f"""
        <h2>Password Updated Successfully</h2>
        <p>Hello {full_name},</p>
        <p>Your CBC AI Support account password has been successfully updated.</p>
        <p>If you did not make this change, please contact support immediately.</p>
        <br>
        <p><em>The CBC AI Support Team</em></p>
        """
        return self.send_email(email, subject, body)
