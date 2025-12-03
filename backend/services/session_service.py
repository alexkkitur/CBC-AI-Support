import jwt
import datetime
import hashlib
from config.database import db
from bson import ObjectId
import os

JWT_SECRET = os.getenv("JWT_SECRET", "cbc_ai_support_secret_key_2025")

class SessionService:
    def create_session(self, user_id: str, user_agent: str, ip_address: str, location: str = "Unknown"):
        """Create a new session"""
        session_id = self._generate_session_id(user_id, user_agent, ip_address)
        
        session_data = {
            'session_id': session_id,
            'user_id': user_id,
            'user_agent': user_agent,
            'ip_address': ip_address,
            'location': location,
            'created_at': datetime.datetime.utcnow(),
            'last_active': datetime.datetime.utcnow(),
            'is_active': True
        }
        
        # Store session in database
        db.sessions.insert_one(session_data)
        
        return session_id
    
    def update_session_activity(self, session_id: str):
        """Update session last activity"""
        db.sessions.update_one(
            {'session_id': session_id, 'is_active': True},
            {'$set': {'last_active': datetime.datetime.utcnow()}}
        )
    
    def get_user_sessions(self, user_id: str):
        """Get all active sessions for a user"""
        sessions = list(db.sessions.find({
            'user_id': user_id,
            'is_active': True
        }).sort('last_active', -1))
        
        result = []
        for session in sessions:
            device_info = self._parse_user_agent(session['user_agent'])
            result.append({
                'id': session['session_id'],
                'deviceType': device_info['device_type'],
                'browser': device_info['browser'],
                'location': session.get('location', 'Unknown'),
                'ipAddress': session['ip_address'],
                'lastActive': session['last_active'].isoformat(),
                'isCurrent': False  # Will be set by the calling function
            })
        
        return result
    
    def terminate_session(self, session_id: str, user_id: str):
        """Terminate a specific session"""
        result = db.sessions.update_one(
            {'session_id': session_id, 'user_id': user_id},
            {'$set': {'is_active': False, 'terminated_at': datetime.datetime.utcnow()}}
        )
        
        return result.modified_count > 0
    
    def terminate_all_other_sessions(self, current_session_id: str, user_id: str):
        """Terminate all sessions except the current one"""
        result = db.sessions.update_many(
            {
                'user_id': user_id,
                'session_id': {'$ne': current_session_id},
                'is_active': True
            },
            {'$set': {'is_active': False, 'terminated_at': datetime.datetime.utcnow()}}
        )
        
        return result.modified_count
    
    def cleanup_expired_sessions(self):
        """Clean up sessions older than 30 days"""
        cutoff_date = datetime.datetime.utcnow() - datetime.timedelta(days=30)
        
        result = db.sessions.update_many(
            {'last_active': {'$lt': cutoff_date}, 'is_active': True},
            {'$set': {'is_active': False, 'terminated_at': datetime.datetime.utcnow()}}
        )
        
        return result.modified_count
    
    def get_session_from_token(self, token: str):
        """Extract session info from JWT token"""
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
            session_id = payload.get('session_id')
            
            if session_id:
                session = db.sessions.find_one({
                    'session_id': session_id,
                    'is_active': True
                })
                return session
            
            return None
        except:
            return None
    
    def _generate_session_id(self, user_id: str, user_agent: str, ip_address: str):
        """Generate a unique session ID"""
        timestamp = str(datetime.datetime.utcnow().timestamp())
        data = f"{user_id}:{user_agent}:{ip_address}:{timestamp}"
        return hashlib.sha256(data.encode()).hexdigest()
    
    def _parse_user_agent(self, user_agent: str):
        """Parse user agent string to extract device and browser info"""
        user_agent = user_agent.lower()
        
        # Determine device type
        if 'mobile' in user_agent or 'android' in user_agent or 'iphone' in user_agent:
            device_type = 'mobile'
        elif 'tablet' in user_agent or 'ipad' in user_agent:
            device_type = 'tablet'
        else:
            device_type = 'desktop'
        
        # Determine browser
        if 'chrome' in user_agent:
            browser = 'Chrome'
        elif 'firefox' in user_agent:
            browser = 'Firefox'
        elif 'safari' in user_agent and 'chrome' not in user_agent:
            browser = 'Safari'
        elif 'edge' in user_agent:
            browser = 'Edge'
        else:
            browser = 'Unknown Browser'
        
        return {
            'device_type': device_type,
            'browser': browser
        }
    
    def generate_token_with_session(self, user_id: str, email: str, session_id: str):
        """Generate JWT token with session information"""
        payload = {
            'user_id': user_id,
            'email': email,
            'session_id': session_id,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(days=7)
        }
        
        token = jwt.encode(payload, JWT_SECRET, algorithm='HS256')
        
        if isinstance(token, bytes):
            token = token.decode('utf-8')
        
        return token