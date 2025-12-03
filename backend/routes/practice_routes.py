from flask import Blueprint, request, jsonify
from middleware.auth_middleware import token_required
from services.ai_service import AIService
from config.database import db
import datetime
import json
import re

practice_bp = Blueprint('practice', __name__)
ai_service = AIService()

@practice_bp.route('/generate', methods=['POST'])
def generate_practice_questions():
    """Generate practice questions using Gemini API based on user's history"""
    try:
        data = request.get_json()
        
        context = data.get('context', '')
        subject = data.get('subject', 'Mathematics')
        grade = data.get('grade', 5)
        count = data.get('count', 5)
        
        # Generate questions based on context or subject
        if context:
            questions = generate_questions_from_context(context, subject, grade, count)
        else:
            questions = generate_questions_with_ai(subject, grade, count)
        
        topic = subject
        
        return jsonify({
            'success': True,
            'questions': questions,
            'topic': topic
        })
        
    except Exception as e:
        print(f"Practice generation error: {e}")
        return jsonify({'success': False, 'error': 'Failed to generate practice questions'}), 500

@practice_bp.route('/check', methods=['POST'])
def check_practice_answer():
    """Use Gemini API to evaluate practice answers with detailed feedback"""
    try:
        data = request.get_json()
        
        question = data.get('question', '')
        answer = data.get('answer', '')
        subject = data.get('subject', 'general')
        
        # Use AI to evaluate the answer
        evaluation = evaluate_answer_with_ai(question, answer, subject)
        
        # Save to database if user is authenticated
        try:
            # Try to get user from token (optional)
            token = request.headers.get('Authorization', '').replace('Bearer ', '')
            if token:
                import jwt
                from flask import current_app
                decoded = jwt.decode(token, current_app.config['SECRET_KEY'], algorithms=['HS256'])
                user_email = decoded.get('email')
                if user_email:
                    save_practice_result(user_email, question, answer, evaluation, subject)
        except:
            pass  # Continue without saving if no valid token
        
        return jsonify({
            'success': True,
            'correct': evaluation['correct'],
            'feedback': evaluation['feedback']
        })
        
    except Exception as e:
        print(f"Practice check error: {e}")
        return jsonify({'success': False, 'error': 'Failed to check practice answer'}), 500

def generate_questions_with_gemini(user_history, topic, count):
    """Generate practice questions using Gemini AI with history context"""
    
    # Build context from user history
    history_context = build_history_context(user_history, topic)
    
    # Structured prompt for Gemini
    prompt = f"""
    You are an expert educational tutor creating practice questions for a student.

    STUDENT LEARNING CONTEXT:
    {history_context}

    TOPIC: {topic}
    NUMBER OF QUESTIONS NEEDED: {count}

    REQUIREMENTS:
    1. Create {count} diverse practice questions based on the student's learning history
    2. Questions should be appropriate for the student's level and interests
    3. Include different question types (multiple choice, short answer, problem-solving)
    4. Make questions engaging and educational
    5. Focus on areas where the student might need more practice

    FORMAT REQUIREMENT:
    Return ONLY a JSON array of questions. No additional text.
    
    EXAMPLE OUTPUT:
    ["What is 15 + 27?", "Explain the process of photosynthesis in plants.", "Solve: 3/4 + 1/2 = ?"]

    NOW GENERATE {count} QUESTIONS FOR TOPIC: {topic}
    """
    
    try:
        # Use your existing Gemini service
        response = ai_service.query_gemini(prompt)
        
        if response:
            questions = extract_questions_from_gemini_response(response, count)
            if questions:
                return questions
        
        # Fallback if Gemini fails
        return generate_fallback_questions(topic, count)
        
    except Exception as e:
        print(f"Gemini question generation error: {e}")
        return generate_fallback_questions(topic, count)

def evaluate_with_gemini(question, user_answer, topic):
    """Use Gemini AI to intelligently evaluate student answers"""
    
    prompt = f"""
    You are a patient, encouraging tutor evaluating a student's answer.

    QUESTION: {question}
    STUDENT'S ANSWER: {user_answer}
    SUBJECT: {topic}

    EVALUATION CRITERIA:
    1. Check if the answer is conceptually correct (not necessarily word-for-word)
    2. Provide constructive feedback
    3. Explain the correct answer clearly
    4. Suggest areas for improvement
    5. Be encouraging and supportive

    OUTPUT FORMAT (JSON only):
    {{
        "is_correct": true/false,
        "score": 0-100,
        "feedback": "Specific feedback on what's good and what needs improvement",
        "explanation": "Clear explanation of the correct answer",
        "suggestions": ["Suggestion 1", "Suggestion 2"]
    }}

    IMPORTANT: Return ONLY valid JSON. No additional text.
    """
    
    try:
        response = ai_service.query_gemini(prompt)
        
        if response:
            evaluation = parse_gemini_evaluation(response)
            if evaluation:
                return evaluation
        
        # Fallback evaluation
        return create_basic_evaluation(question, user_answer)
        
    except Exception as e:
        print(f"Gemini evaluation error: {e}")
        return create_basic_evaluation(question, user_answer)

def build_history_context(user_history, topic):
    """Build learning context from user's history"""
    if not user_history:
        return f"New student starting with {topic}. Begin with fundamental concepts."
    
    context = f"Student's recent activity in {topic}:\n"
    
    for i, item in enumerate(user_history[:5], 1):
        question = item.get('question', 'No question')
        subject = item.get('subject', 'general')
        context += f"{i}. {question} (Subject: {subject})\n"
    
    # Add learning pattern analysis
    question_complexity = analyze_question_complexity(user_history)
    context += f"\nLearning Level: {question_complexity}"
    
    return context

def analyze_question_complexity(history):
    """Simple analysis of student's question complexity"""
    if not history:
        return "Beginner"
    
    avg_words = sum(len(item.get('question', '').split()) for item in history) / len(history)
    
    if avg_words < 8:
        return "Beginner - Basic concepts"
    elif avg_words < 15:
        return "Intermediate - Developing understanding"
    else:
        return "Advanced - Complex topics"

def extract_questions_from_gemini_response(response, expected_count):
    """Extract questions from Gemini response with robust parsing"""
    try:
        # Try to parse as JSON first
        if response.strip().startswith('['):
            questions = json.loads(response)
            if isinstance(questions, list) and all(isinstance(q, str) for q in questions):
                # Clean "question": prefix from each question
                cleaned = [re.sub(r'^["\']?question["\']?\s*:\s*["\']?', '', q, flags=re.IGNORECASE).strip('"\'') for q in questions]
                return cleaned[:expected_count]
        
        # Fallback parsing for non-JSON responses
        lines = response.split('\n')
        questions = []
        
        for line in lines:
            line = line.strip()
            # Skip empty lines and non-question lines
            if not line or len(line) < 10:
                continue
            
            # Remove numbers, bullets, and "question": prefix
            clean_line = re.sub(r'^(\d+[\.\)]?|\-|\*|\•)\s*', '', line)
            clean_line = re.sub(r'^["\']?question["\']?\s*:\s*["\']?', '', clean_line, flags=re.IGNORECASE)
            clean_line = clean_line.strip('"\'')
            
            # Look for question patterns
            if ('?' in clean_line or 
                'explain' in clean_line.lower() or 
                'solve' in clean_line.lower() or
                'calculate' in clean_line.lower() or
                'what' in clean_line.lower() or
                'how' in clean_line.lower()):
                
                # Clean up the question
                question = clean_line.split('?')[0] + '?' if '?' in clean_line else clean_line
                questions.append(question.strip())
        
        return questions[:expected_count]
        
    except Exception as e:
        print(f"Question extraction error: {e}")
        return None

def parse_gemini_evaluation(response):
    """Parse evaluation from Gemini's JSON response"""
    try:
        # Clean the response - remove markdown code blocks
        clean_response = re.sub(r'```json\s*|\s*```', '', response).strip()
        
        evaluation = json.loads(clean_response)
        
        # Validate required fields
        required_fields = ['is_correct', 'score', 'feedback', 'explanation']
        if all(field in evaluation for field in required_fields):
            # Ensure suggestions exists
            if 'suggestions' not in evaluation:
                evaluation['suggestions'] = ["Keep practicing!", "Review the main concepts."]
            
            return evaluation
            
    except Exception as e:
        print(f"Evaluation parsing error: {e}")
    
    return None

def create_basic_evaluation(question, user_answer):
    """Create basic evaluation when AI fails"""
    return {
        'is_correct': False,
        'score': 50,
        'feedback': 'Automatic evaluation is currently unavailable. Please review with your teacher.',
        'explanation': 'I cannot evaluate this answer automatically right now. The system will be back soon!',
        'suggestions': ['Try asking your teacher for feedback', 'Review your textbook or notes']
    }

def save_practice_result(user_email, question, user_answer, evaluation, topic='practice'):
    """Save practice results to database"""
    try:
        practice_data = {
            'user_email': user_email,
            'question': question,
            'user_answer': user_answer,
            'is_correct': evaluation.get('correct', False),
            'score': 100 if evaluation.get('correct', False) else 0,
            'feedback': evaluation.get('feedback', ''),
            'topic': topic,
            'timestamp': datetime.datetime.utcnow(),
            'type': 'practice_session'
        }
        
        db.practice_results.insert_one(practice_data)
        print(f"✅ Saved practice result for {user_email}")
        
    except Exception as e:
        print(f"❌ Failed to save practice result: {e}")

def generate_questions_from_context(context, subject, grade, count):
    """Generate questions based on chat context using AI"""
    try:
        prompt = f"""
        Based on this conversation context, generate {count} practice questions for Grade {grade} {subject}:
        
        Context: {context}
        
        Generate questions that are:
        1. Related to the topics discussed
        2. Appropriate for Grade {grade} level in {subject}
        3. Follow Kenyan CBC curriculum standards
        4. Educational and engaging
        5. Varied in difficulty but suitable for the grade level
        
        Return only a JSON array of questions, no other text.
        Example: ["Question 1?", "Question 2?", "Question 3?"]
        """
        
        response = ai_service.query_gemini(prompt)
        if response:
            questions = extract_questions_from_gemini_response(response, count)
            if questions and len(questions) > 0:
                return questions
    except Exception as e:
        print(f"Context question generation error: {e}")
    
    # Fallback to subject-based questions
    return generate_questions_with_ai(subject, grade, count)

def generate_questions_with_ai(subject, grade, count):
    """Generate questions using AI based on subject and grade level"""
    try:
        prompt = f"""
        Generate {count} practice questions for Grade {grade} {subject} following the Kenyan CBC curriculum.
        
        Requirements:
        1. Questions must be appropriate for Grade {grade} level
        2. Cover key concepts in {subject} for this grade
        3. Include varied question types (multiple choice, short answer, problem solving)
        4. Be engaging and educational
        5. Follow CBC learning outcomes
        
        Grade {grade} {subject} should focus on:
        - Grade 1-3: Basic concepts, simple problems
        - Grade 4-6: Intermediate concepts, multi-step problems
        - Grade 7-9: Advanced concepts, complex problem solving
        
        Return only a JSON array of questions, no other text.
        Example: ["What is 2 + 3?", "Explain photosynthesis", "Write a sentence using 'because'"]
        """
        
        response = ai_service.query_gemini(prompt)
        if response:
            questions = extract_questions_from_gemini_response(response, count)
            if questions and len(questions) > 0:
                return questions
    except Exception as e:
        print(f"AI question generation error: {e}")
    
    # Fallback to predefined questions
    return generate_fallback_questions(subject.lower(), grade, count)

def evaluate_answer_with_ai(question, answer, subject):
    """Use AI to evaluate student answers intelligently"""
    try:
        prompt = f"""
        You are a patient, encouraging teacher evaluating a student's answer.
        
        Question: {question}
        Student's Answer: {answer}
        Subject: {subject}
        
        Evaluate the answer and provide:
        1. Whether it's correct (true/false)
        2. Constructive, encouraging feedback
        3. If wrong, gently explain the correct answer
        4. Always be positive and supportive
        
        Return only JSON format:
        {{
            "correct": true/false,
            "feedback": "Your encouraging feedback here"
        }}
        
        Be encouraging even for wrong answers. Focus on learning, not just correctness.
        """
        
        response = ai_service.query_gemini(prompt)
        if response:
            try:
                # Clean response and parse JSON
                clean_response = response.strip()
                if clean_response.startswith('```json'):
                    clean_response = clean_response[7:-3]
                elif clean_response.startswith('```'):
                    clean_response = clean_response[3:-3]
                
                evaluation = json.loads(clean_response)
                if 'correct' in evaluation and 'feedback' in evaluation:
                    return evaluation
            except json.JSONDecodeError:
                pass
    except Exception as e:
        print(f"AI evaluation error: {e}")
    
    # Fallback evaluation
    return {
        'correct': len(answer.strip()) > 5,
        'feedback': "Good effort! Keep practicing to improve your understanding."
    }

def generate_fallback_questions(topic, grade, count):
    """CBC-aligned fallback questions for grades 1-9"""
    cbc_questions = {
        'mathematics': {
            1: ["What is 2 + 3?", "Which is bigger: 5 or 3?", "What comes after 7?", "What is 1 + 1?", "Count: How many is 4 + 1?"],
            2: ["What is 15 + 7?", "Count by 2s: 2, 4, 6, ?", "What is 20 - 8?", "How many sides does a triangle have?", "What is 5 × 2?"],
            3: ["What is 6 × 4?", "What is 24 ÷ 3?", "Round 47 to the nearest 10", "What is 1/2 of 10?", "Complete: 3, 6, 9, ?"],
            4: ["What is 3/4 + 1/4?", "Find the area of a rectangle 5cm × 3cm", "What is 125 × 8?", "Convert 1/2 to decimal", "What is 456 + 789?"],
            5: ["What is the place value of 7 in 47,856?", "What is 3/5 + 1/5?", "Find area of rectangle 12cm × 8cm", "What is 20% of 150?", "Round 3,847 to nearest hundred"],
            6: ["Simplify 3/9 to lowest terms", "Solve: 3x + 7 = 22", "What is LCM of 6 and 8?", "Find area of triangle base 10cm height 6cm", "Convert 0.75 to percentage"],
            7: ["Solve: 2x - 5 = 11", "What is probability of rolling a 6?", "Find volume of cube side 5cm", "Simplify: 3(x + 4) - 2x", "Calculate compound interest on 1000 at 5% for 2 years"],
            8: ["Solve: x² - 5x + 6 = 0", "What is sin(30°)?", "Find gradient of y = 3x + 2", "Expand: (x + 3)(x - 2)", "Calculate surface area of cylinder radius 3cm height 10cm"],
            9: ["Differentiate: f(x) = x³ + 2x²", "Solve: 2x + y = 7, x - y = 2", "Find nth term of: 3, 7, 11, 15", "Calculate standard deviation of: 2,4,6,8,10", "Prove Pythagoras theorem"]
        },
        'science': {
            1: ["Name 3 parts of your body", "What do plants need to grow?", "Is the sun hot or cold?", "Name 2 animals", "What do we use to see?"],
            2: ["What are the 5 senses?", "Name 3 animals that live in water", "What happens when ice melts?", "Why do we need water?", "Name parts of a plant"],
            3: ["What is photosynthesis?", "Name 3 states of matter", "Why do we breathe?", "What is the sun?", "How do plants get food?"],
            4: ["What is the water cycle?", "Name 3 types of rocks", "What causes day and night?", "What is evaporation?", "Name parts of a flower"],
            5: ["Name parts of digestive system", "What is function of the heart?", "Explain water cycle", "What are 3 types of rocks?", "How do plants reproduce?"],
            6: ["Describe photosynthesis process", "What are functions of skeleton?", "Explain physical vs chemical changes", "What is solar system?", "How does respiratory system work?"],
            7: ["Explain cell structure", "What is Newton's first law?", "Describe the carbon cycle", "What are renewable energy sources?", "Explain how vaccines work"],
            8: ["Describe mitosis process", "What is Newton's second law?", "Explain DNA structure", "What causes earthquakes?", "How does the immune system work?"],
            9: ["What is DNA and how does it work?", "Explain greenhouse effect", "Describe evolution process", "What is genetic engineering?", "Explain nuclear fission"]
        },
        'english': {
            1: ["What is your name?", "Name 3 colors", "What sound does a cow make?", "Say the alphabet A-E", "Name 3 animals"],
            2: ["Write sentence about your family", "What is opposite of 'big'?", "Name 3 things you eat", "What is a noun?", "Write your name"],
            3: ["What is a noun? Give example", "Write past tense of 'run'", "What is plural of 'child'?", "What is a verb?", "Write a sentence"],
            4: ["What is adjective? Give 3 examples", "Write paragraph about school", "Difference between 'their' and 'there'?", "What is a pronoun?", "Identify verb in: 'Dog barked'"],
            5: ["Write sentence using simile", "Difference: 'their', 'there', 'they're'?", "What is compound sentence?", "Write past tense of 'swim'", "What is an adverb?"],
            6: ["Write persuasive paragraph", "Active vs passive voice?", "Identify metaphor in: 'Time is money'", "Write formal letter", "What is personification?"],
            7: ["Analyze theme in a story", "Write formal letter to principal", "What is alliteration? Give examples", "What is irony?", "Write descriptive essay"],
            8: ["Compare two characters from literature", "Write critical essay about poem", "What is symbolism?", "Analyze author's style", "Write argumentative essay"],
            9: ["Analyze symbolism in literature", "Write research essay with citations", "Discuss social media impact on communication", "What is satire?", "Analyze rhetorical devices"]
        },
        'kiswahili': {
            1: ["Sema jina lako", "Hesabu 1-5", "Ni rangi gani hii?", "Taja wanyama 2", "Sema 'asante'"],
            2: ["Andika sentensi kuhusu familia", "Kinyume cha 'kubwa'?", "Taja vitu 3 vya kula", "Ni nini nomino?", "Andika jina lako"],
            3: ["Ni nini nomino? Toa mfano", "Andika wakati uliopita wa 'kukimbia'", "Wingi wa 'mtoto'?", "Ni nini kitenzi?", "Andika sentensi"],
            4: ["Ni nini kivumishi? Toa mifano 3", "Andika aya kuhusu shule", "Tofauti: 'wao' na 'hao'?", "Ni nini kielezi?", "Tambua kitenzi"],
            5: ["Andika sentensi ukitumia 'furaha'", "Tofauti: nomino na kitenzi?", "Andika wingi wa 'mti'", "Eleza methali 'Haraka haraka haina baraka'", "Ni nini kivumishi?"],
            6: ["Tofauti: hadithi na ngano?", "Andika shairi mistari 4", "Ni nini tamathali za semi?", "Andika insha kuhusu mazingira", "Eleza umuhimu wa Kiswahili"],
            7: ["Changanua dhamira katika hadithi", "Andika insha ya hoja", "Eleza aina za vihusishi", "Ni nini tashbihi?", "Andika barua rasmi"],
            8: ["Linganisha wahusika wawili", "Andika uchambuzi wa shairi", "Eleza matumizi ya lugha ya picha", "Ni nini taswira?", "Changanua mtindo"],
            9: ["Changanua mtindo wa mwandishi", "Andika tasnifu", "Jadili mchango wa fasihi ya Kiswahili", "Eleza sitiari", "Changanua tamthilia"]
        }
    }
    
    subject_key = topic.lower()
    if subject_key not in cbc_questions:
        subject_key = 'mathematics'
    
    grade_questions = cbc_questions[subject_key].get(grade, cbc_questions[subject_key].get(5, []))
    return grade_questions[:count]