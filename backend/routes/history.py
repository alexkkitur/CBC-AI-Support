from flask import Blueprint, request, jsonify
from flask_cors import cross_origin
from config.database import db
from middleware.auth_middleware import token_required

history_bp = Blueprint('history_bp', __name__)

@history_bp.route('/history/<history_id>', methods=['DELETE'])
@cross_origin()
@token_required
def delete_history(history_id):
    try:
        from bson import ObjectId
        result = db.assignments.delete_one({'_id': ObjectId(history_id)})
        
        if result.deleted_count > 0:
            return jsonify({'success': True, 'message': 'Deleted successfully'}), 200
        else:
            return jsonify({'success': False, 'error': 'Item not found'}), 404
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@history_bp.route('/history', methods=['GET'])
@cross_origin()
@token_required
def get_history():
    """Fetch user interaction history from assignments collection"""
    try:
        current_user = request.current_user
        user_email = current_user['email']
        
        print(f"🔍 Fetching history for: {user_email}")
        
        # Direct database query to assignments collection
        history_docs = list(db.assignments.find({
            'user_email': user_email
        }).sort('timestamp', -1).limit(50))
        
        print(f"📂 Found {len(history_docs)} history items")
        for doc in history_docs:
            if 'session_data' in doc:
                print(f"  ✅ Has session_data: {doc.get('question', 'unknown')[:50]}")
        
        # Format for frontend
        formatted_history = []
        for doc in history_docs:
            formatted_item = {
                "_id": str(doc["_id"]),
                "question": doc.get("question", ""),
                "response": doc.get("ai_response", "No response"),
                "subject": doc.get("subject", "general"),
                "timestamp": doc.get("timestamp"),
                "type": "chat"
            }
            
            # Include session_data if it exists (for practice sessions)
            if "session_data" in doc:
                import json
                formatted_item["response"] = json.dumps(doc["session_data"]) if isinstance(doc["session_data"], dict) else doc["session_data"]
                print(f"📊 Found session_data for {doc.get('question', 'unknown')}")
            
            formatted_history.append(formatted_item)
        
        return jsonify({
            "success": True,
            "history": formatted_history,
            "count": len(formatted_history)
        }), 200
        
    except Exception as e:
        print(f"❌ History fetch error: {e}")
        return jsonify({
            "success": False, 
            "error": str(e)
        }), 500