import os
import datetime
import io
from PIL import Image
import PyPDF2

from config.database import db
from services.ai_service import AIService
from services.ocr_service import OCRService

class AssignmentService:
    def __init__(self):
        self.ai_service = AIService()
        self.ocr_service = OCRService()
        self.allowed_extensions = {'png', 'jpg', 'jpeg', 'gif', 'pdf', 'bmp', 'tiff', 'webp'}
    
    def allowed_file(self, filename):
        return '.' in filename and filename.rsplit('.', 1)[1].lower() in self.allowed_extensions
    
    def _extract_text_from_pdf(self, pdf_data):
        """Extract text from PDF data"""
        try:
            pdf_file = io.BytesIO(pdf_data)
            pdf_reader = PyPDF2.PdfReader(pdf_file)
            
            text = ""
            for page in pdf_reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
            
            return {'success': True, 'text': text.strip()}
            
        except Exception as e:
            return {'success': False, 'error': f'PDF processing failed: {str(e)}'}
    
    def _clean_extracted_text(self, text):
        """Clean and format extracted text"""
        if not text:
            return ""
        
        lines = [line.strip() for line in text.split('\n') if line.strip()]
        cleaned_text = ' '.join(lines)
        cleaned_text = ' '.join(cleaned_text.split())
        
        return cleaned_text.strip()
    
    def process_uploaded_file(self, file, user_email):
        """Process uploaded file and extract text"""
        try:
            if file.filename == '':
                return {'error': 'No file selected'}
            
            if not self.allowed_file(file.filename):
                return {
                    'error': f'Invalid file type. Supported formats: {", ".join(self.allowed_extensions)}'
                }
            
            file_data = file.read()
            
            if len(file_data) == 0:
                return {'error': 'File is empty'}
            
            file_extension = file.filename.rsplit('.', 1)[1].lower()
            
            # Process based on file type
            if file_extension == 'pdf':
                extraction_result = self._extract_text_from_pdf(file_data)
            else:
                extraction_result = self.ocr_service.extract_text_from_image(file_data)
            
            if not extraction_result['success']:
                return {
                    'error': extraction_result.get('error', 'Text extraction failed'),
                    'suggestion': 'Please type your question manually or try a clearer file.'
                }
            
            extracted_text = extraction_result['text']
            
            # Generate AI response
            ai_response = self.ai_service.generate_ai_response(extracted_text)
            detected_subject = self.ai_service.detect_subject(extracted_text)
            
            # Save to database and award XP
            save_result = self._save_to_database(
                user_email=user_email,
                question=extracted_text,
                ai_response=ai_response,
                source='file_upload',
                subject=detected_subject,
                filename=file.filename
            )
            
            # Award XP for file upload
            self._award_xp(user_email, 15, 'file_upload')
            
            if not save_result:
                print("⚠️ Failed to save to database, but continuing...")
            
            return {
                'success': True,
                'extracted_text': extracted_text,  # ✅ FIXED
                'ai_response': ai_response,        # ✅ FIXED
                'subject': detected_subject,       # ✅ FIXED
                'question': extracted_text,        # ✅ ADDED
                'filename': file.filename
            }
            
        except Exception as e:
            print(f"File processing error: {e}")
            return {'error': f'File processing failed: {str(e)}'}
    
    def process_question(self, question, user_email, context=None, question_type=None):
        """Process direct text question"""
        try:
            # Check if this is a practice session with session data in context
            session_data = None
            print(f"🔍 Question type: {question_type}, Context length: {len(context) if context else 0}")
            if context and question_type == 'practice':
                try:
                    import json
                    session_data = json.loads(context) if isinstance(context, str) else context
                    print(f"✅ Parsed session data: {session_data}")
                except Exception as e:
                    print(f"❌ Failed to parse session data: {e}")
            
            ai_response = self.ai_service.generate_ai_response(question)
            detected_subject = self.ai_service.detect_subject(question)
            
            # Save to database and award XP
            save_result = self._save_to_database(
                user_email=user_email,
                question=question,
                ai_response=ai_response,
                source='text_input',
                subject=detected_subject,
                session_data=session_data
            )
            
            # Award XP for question
            self._award_xp(user_email, 10, 'question')
            
            if not save_result:
                print("⚠️ Failed to save to database, but continuing...")
            
            return {
                'success': True,
                'question': question,
                'ai_response': ai_response,    # ✅ FIXED
                'subject': detected_subject    # ✅ FIXED
            }
            
        except Exception as e:
            print(f"Question processing error: {e}")
            return {'error': f'Question processing failed: {str(e)}'}
    
    # ... rest of your methods remain the same
    def get_user_history(self, user_email, limit=50):
        """Get user's question and response history - FIXED VERSION"""
        try:
            print(f"🔍 Fetching history for: {user_email}")
            
            # FIXED: Direct database operations without truth testing
            history = []
            
            # Try assignments collection first (where most data is)
            try:
                assignments = list(db.assignments.find(
                    {'user_email': user_email}
                ).sort('timestamp', -1).limit(limit))
                history.extend(assignments)
                print(f"📂 Found {len(assignments)} in assignments collection")
            except Exception as e:
                print(f"❌ Error reading assignments: {e}")
            
            # If no assignments found, try interactions collection
            if not history:
                try:
                    # Use get_collection method to safely access interactions
                    interactions_coll = db.get_collection('interactions')
                    interactions = list(interactions_coll.find(
                        {'user_email': user_email}
                    ).sort('timestamp', -1).limit(limit))
                    history.extend(interactions)
                    print(f"📂 Found {len(interactions)} in interactions collection")
                except Exception as e:
                    print(f"ℹ️ No interactions collection or error: {e}")
            
            # Format the history
            formatted_history = []
            for item in history:
                try:
                    formatted_item = {
                        '_id': str(item.get('_id', '')),
                        'user_email': item.get('user_email', ''),
                        'question': item.get('question', 'No question'),
                        'ai_response': item.get('ai_response', item.get('response', 'No response')),
                        'timestamp': item.get('timestamp', datetime.datetime.utcnow()),
                        'source': item.get('source', 'unknown'),
                        'subject': item.get('subject', 'general'),
                        'filename': item.get('filename', '')
                    }
                    
                    # Convert timestamp to ISO format
                    if isinstance(formatted_item['timestamp'], datetime.datetime):
                        formatted_item['timestamp'] = formatted_item['timestamp'].isoformat()
                    
                    formatted_history.append(formatted_item)
                    
                except Exception as e:
                    print(f"❌ Error formatting history item: {e}")
                    continue
            
            print(f"📊 Returning {len(formatted_history)} history items")
            return formatted_history
            
        except Exception as e:
            print(f"❌ History fetch error: {e}")
            return []
    
    def _save_to_database(self, user_email, question, ai_response, source, subject, filename=None, session_data=None):
        """Save user interaction to database - FIXED VERSION"""
        try:
            interaction_data = {
                'user_email': user_email,
                'question': question,
                'ai_response': ai_response,
                'timestamp': datetime.datetime.utcnow(),
                'source': source,
                'subject': subject
            }
            
            if filename:
                interaction_data['filename'] = filename
            
            if session_data:
                interaction_data['session_data'] = session_data
                print(f"💾 Saving with session_data: {len(str(session_data))} chars")
            
            # FIXED: Direct database operations without truth testing
            saved = False
            
            # Save to assignments collection (primary) - THIS WORKS
            try:
                db.assignments.insert_one(interaction_data.copy())
                print(f"✅ Saved to assignments collection for {user_email}")
                saved = True
            except Exception as e:
                print(f"❌ Failed to save to assignments: {e}")
            
            # Try to save to interactions collection if it exists
            try:
                # Use get_collection method to safely access interactions
                interactions_coll = db.get_collection('interactions')
                interactions_coll.insert_one(interaction_data.copy())
                print(f"✅ Saved to interactions collection for {user_email}")
                saved = True
            except Exception as e:
                print(f"ℹ️ Interactions collection not available: {e}")
            
            return saved
            
        except Exception as e:
            print(f"❌ Database save failed: {e}")
            return False
    
    def _award_xp(self, user_email, points, action_type):
        """Award XP points to user"""
        try:
            print(f"🎯 Starting XP award: {points} points to {user_email} for {action_type}")
            
            # Check if user exists first
            user = db.users.find_one({'email': user_email})
            if not user:
                print(f"❌ User not found: {user_email}")
                return
            
            print(f"👤 User found: {user_email}, current XP: {user.get('xp', 0)}")
            
            # Update user's XP in database
            result = db.users.update_one(
                {'email': user_email},
                {'$inc': {'xp': points}}
            )
            
            print(f"💾 Database update result: matched={result.matched_count}, modified={result.modified_count}")
            
            # Verify the update
            updated_user = db.users.find_one({'email': user_email})
            print(f"🔄 Updated user XP: {updated_user.get('xp', 0)}")
            
            print(f"✨ Successfully awarded {points} XP to {user_email} for {action_type}")
            
        except Exception as e:
            print(f"❌ Failed to award XP: {e}")
            import traceback
            traceback.print_exc()
    
    def get_supported_formats(self):
        """Get supported file formats information"""
        return {
            'image_formats': ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'tiff', 'webp'],
            'document_formats': ['pdf'],
            'max_file_size_mb': 2
        }