from flask import Blueprint, request, jsonify
from services.assignment_service import AssignmentService
from middleware.auth_middleware import token_required

# Create blueprint
assignment_bp = Blueprint('assignment', __name__)
assignment_service = AssignmentService()

@assignment_bp.route('/upload', methods=['POST'])
@token_required
def upload_file():
    """Handle file upload for OCR processing"""
    try:
        current_user = request.current_user  # Get from request
        
        # Enforce a reasonable server-side max upload size (2MB) to match frontend validation
        max_bytes = 2 * 1024 * 1024
        if request.content_length and request.content_length > max_bytes:
            return jsonify({'success': False, 'error': 'File too large (max 2MB)'}), 413

        if 'file' not in request.files:
            return jsonify({'success': False, 'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'success': False, 'error': 'No file selected'}), 400

        # Basic MIME sniffing using file signature (read a small prefix and rewind)
        try:
            prefix = file.stream.read(512) or b''
        except Exception:
            prefix = b''
        try:
            file.stream.seek(0)
        except Exception:
            pass

        # Detect common signatures
        detected = None
        sig = prefix[:12]
        if sig.startswith(b"%PDF"):
            detected = 'pdf'
        elif sig.startswith(b"\xff\xd8"):
            detected = 'jpeg'
        elif sig.startswith(b"\x89PNG\r\n\x1a\n"):
            detected = 'png'
        elif sig[:4] == b'RIFF' and b'WEBP' in sig:
            detected = 'webp'
        elif sig.startswith(b'GIF'):
            detected = 'gif'

        # Validate extension
        filename = file.filename or ''
        ext = filename.rsplit('.', 1)[1].lower() if '.' in filename else ''
        if not assignment_service.allowed_file(filename):
            return jsonify({'success': False, 'error': 'Invalid file type. Supported formats: png, jpg, jpeg, gif, bmp, tiff, webp, pdf'}), 415

        # If we detected a signature but it doesn't match the extension, reject
        if detected and ext:
            ext_equiv = 'jpeg' if ext in ('jpg', 'jpeg') else ext
            if ext_equiv != detected:
                return jsonify({'success': False, 'error': f'File content mismatch: detected {detected} but extension is .{ext}'}), 415

        result = assignment_service.process_uploaded_file(file, current_user['email'])
        
        if 'error' in result:
            return jsonify({'success': False, 'error': result['error']}), 400
        
        return jsonify({
            'success': True,
            'extracted_text': result.get('extracted_text'),
            'subject': result.get('subject'),
            'question': result.get('question'),
            'ai_response': result.get('ai_response')
        }), 200
        
    except Exception as e:
        print(f"Upload route error: {e}")
        return jsonify({'success': False, 'error': f'Upload failed: {str(e)}'}), 500

@assignment_bp.route('/ask', methods=['POST'])
@token_required
def ask_question():
    """Handle text question processing"""
    try:
        current_user = request.current_user  # Get from request
        data = request.get_json()
        
        if not data or 'question' not in data:
            return jsonify({'success': False, 'error': 'No question provided'}), 400
        
        question = data['question']
        result = assignment_service.process_question(question, current_user['email'])
        
        if 'error' in result:
            return jsonify({'success': False, 'error': result['error']}), 400
        
        return jsonify({
            'success': True,
            'question': result.get('question'),
            'subject': result.get('subject'),
            'ai_response': result.get('ai_response')
        }), 200
        
    except Exception as e:
        print(f"Ask question route error: {e}")
        return jsonify({'success': False, 'error': f'Question processing failed: {str(e)}'}), 500

@assignment_bp.route('/health', methods=['GET'])
def health_check():
    """Assignment service health check"""
    return jsonify({
        'status': 'healthy',
        'service': 'assignment',
        'supported_formats': assignment_service.get_supported_formats()
    })
