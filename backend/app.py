import os
from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app, methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'])

# Configuration
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024
app.config['SECRET_KEY'] = os.getenv('JWT_SECRET')
if not app.config['SECRET_KEY']:
    raise ValueError('JWT_SECRET environment variable must be set')

# Create directories
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Import and register blueprints
from routes.auth_routes import auth_bp
from routes.ask import ask_bp
from routes.assignment_routes import assignment_bp
from routes.analytics_routes import analytics_bp
from routes.history import history_bp
from routes.practice_routes import practice_bp
from routes.security_routes import security_bp

# Register auth routes under /api/auth
app.register_blueprint(auth_bp, url_prefix='/api/auth')
# Register open ask routes first so /api/ask can be reached without token
app.register_blueprint(ask_bp, url_prefix='/api')
# Protected assignment routes (may include protected /ask) are registered after
app.register_blueprint(assignment_bp, url_prefix='/api')
app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
app.register_blueprint(history_bp, url_prefix='/api')
app.register_blueprint(practice_bp, url_prefix='/api/practice')
app.register_blueprint(security_bp, url_prefix='/api/security')

@app.route('/')
def home():
    """Root endpoint"""
    return {
        "message": "AI Tutor Backend - Ready to Help!",
        "status": "All systems operational",
        "endpoints": {
            "health": "/api/health",
            "upload": "/api/upload",
            "ask": "/api/ask",
            "history": "/api/history",
            "practice": "/api/practice/generate",
            "check-practice": "/api/practice/check",
            "auth": "/api/auth/*",
            "analytics": "/api/analytics/*",
            "security": "/api/security/*"
        },
    }

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    # Import the API keys directly from environment variables for health check
    HUGGINGFACE_API_KEY = os.getenv('HUGGINGFACE_API_KEY')
    GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')
    
    return jsonify({
        'status': 'healthy',
        'apis_configured': {
            'huggingface': bool(HUGGINGFACE_API_KEY),
            'gemini': bool(GEMINI_API_KEY)
        },
        'capabilities': [
            'Mathematics problem solving',
            'Science explanations',
            'History and social studies', 
            'Kiswahili language support',
            'Technology concepts',
            'English language arts',
            'Practice question generation',  # ADD THIS
            'Answer evaluation and feedback'  # ADD THIS
        ],
        'message': 'AI Tutor Backend - Ready to help with any question!'
    })

# Add debug route to check all registered routes
@app.route('/api/debug-routes')
def debug_routes():
    """Debug endpoint to see all registered routes"""
    routes = []
    for rule in app.url_map.iter_rules():
        if 'static' not in rule.endpoint:  # Exclude static routes
            routes.append({
                'endpoint': rule.endpoint,
                'methods': list(rule.methods),
                'path': str(rule)
            })
    return jsonify({'routes': routes})

if __name__ == '__main__':
    print("🚀 AI TUTOR BACKEND STARTED SUCCESSFULLY!")
    print("📚 Ready to handle questions in: Math, Science, History, Kiswahili, Technology, English")
    print("🎯 NEW: Practice question generation enabled!")
    print("📝 NEW: Answer evaluation and feedback system ready!")
    print("🔐 Authentication system: Enabled")
    print("📊 Analytics system: Enabled")
    print("🌐 Server running on: http://localhost:5000")
    print("🔍 Debug routes available at: http://localhost:5000/api/debug-routes")
    # Run with debug mode controlled by environment variable
    debug_mode = os.getenv('FLASK_DEBUG', 'False').lower() == 'true'
    app.run(debug=debug_mode, host='0.0.0.0', port=5000)