from flask import Blueprint, request, jsonify
from flask_cors import cross_origin
from services.ai_service import AIService
from services.db_helper import save_interaction
from services.assignment_service import AssignmentService
import time
from datetime import datetime

ask_bp = Blueprint('ask_bp', __name__)
ai_service = AIService()
assignment_service = AssignmentService()

@ask_bp.route('/ask', methods=['POST'])
@cross_origin()
def ask_question():
    start_time = time.time()
    data = request.get_json()
    
    if not data:
        return jsonify({"error": "No JSON data provided"}), 400
    
    question = data.get('question', '')
    context = data.get('context', '')
    user_email = data.get('user_email', '')
    chat_id = data.get('chat_id', '')
    question_type = data.get('type', None)
    
    if not question:
        return jsonify({"error": "Question is required"}), 400
    
    print(f"📝 Received question: {question}")
    
    # Process question through assignment service to award XP
    try:
        print(f"🎯 Processing question for user: {user_email}")
        result = assignment_service.process_question(question, user_email, context, question_type)
        print(f"📊 Assignment service result: {result}")
        if result.get('success'):
            ai_response = result['ai_response']
            print(f"✅ Processed question and awarded 10 XP for {user_email}")
        else:
            ai_response = ai_service.generate_ai_response(question, context)
            print(f"⚠️ Fallback to direct AI response")
    except Exception as e:
        print(f"❌ Failed to process via AssignmentService: {e}")
        ai_response = ai_service.generate_ai_response(question, context)
    
    print(f"🤖 AI response: {ai_response}")
    
    return jsonify({"answer": ai_response, "xp_awarded": True, "chat_id": chat_id})