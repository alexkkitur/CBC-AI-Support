import os
import re
import requests
import json
from fractions import Fraction
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# API Keys from environment variables
HUGGINGFACE_API_KEY = os.getenv('HUGGINGFACE_API_KEY')
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')

# We'll attempt to import Google Generative AI lazily inside the service
genai = None
types = None
GEMINI_AVAILABLE = False

class AIService:
    def __init__(self):
        self.client = None
        # Lazy import and initialization of Google Generative AI (Gemini)
        if GEMINI_API_KEY:
            try:
                try:
                    import google.generativeai as genai_local
                    types_local = getattr(genai_local, "types", None)
                    genai_module = genai_local
                except Exception:
                    try:
                        from google import genai as genai_local2  # type: ignore
                        types_local = getattr(genai_local2, "types", None)
                        genai_module = genai_local2
                    except Exception:
                        genai_module = None
                        types_local = None

                if genai_module:
                    # initialize client according to available API
                    if hasattr(genai_module, "Client"):
                        self.client = genai_module.Client(api_key=GEMINI_API_KEY)
                        print("✅ Gemini client initialized with genai.Client")
                    elif hasattr(genai_module, "configure"):
                        genai_module.configure(api_key=GEMINI_API_KEY)
                        self.client = genai_module
                        print("✅ Gemini client configured with genai.configure")
                    else:
                        self.client = genai_module
                        print("✅ Gemini client set to genai module (fallback)")

                    # expose module-level references for other methods
                    globals()['genai'] = genai_module
                    globals()['types'] = types_local
                    globals()['GEMINI_AVAILABLE'] = True
                else:
                    print("❌ Gemini package not importable; skipping Gemini initialization")
            except Exception as e:
                self.client = None
                print(f"❌ Gemini client initialization failed: {e}")

    def detect_subject(self, question):
        """Detect the subject area of the question - improved to catch numeric/fraction math"""
        # Normalize and attempt to recover spacing/ocr-joined tokens (e.g. "Whatistheplacevalue")
        q = question or ""
        # insert spaces between letters and digits and vice versa
        q = re.sub(r'(?<=\d)(?=[A-Za-z])', ' ', q)
        q = re.sub(r'(?<=[A-Za-z])(?=\d)', ' ', q)
        # replace common OCR artifacts: remove excessive punctuation and collapse runs
        q = re.sub(r'[_\-\n\r]+', ' ', q)
        q = re.sub(r'\s+', ' ', q)
        question_lower = q.lower().strip()
        
        subject_keywords = {
            'math': ['math', 'calculate', 'solve', 'equation', 'fraction', 'algebra', 'geometry', 'addition', 'subtract', 'multiply', 'divide', 'sum', 'add', 'plus', 'minus', '+', '-', '×', '÷'],
            'science': ['science', 'biology', 'chemistry', 'physics', 'photosynthesis', 'energy', 'cell', 'experiment', 'molecule', 'atom'],
            'history': ['history', 'historic', 'independence', 'colonial', 'war', 'century', 'mau mau', 'kenyatta', 'historical', 'past'],
            'kiswahili': ['kiswahili', 'swahili', 'lugha', 'sarufi', 'tafsiri', 'translate', 'viwakilishi', 'nomino', 'kitenzi'],
            'technology': ['technology', 'computer', 'programming', 'internet', 'digital', 'code', 'software', 'hardware'],
            'english': ['english', 'grammar', 'literature', 'essay', 'poem', 'story', 'write', 'read', 'comprehension']
        }
        
        # quick regex check for fraction/arithmetic patterns
        fraction_pattern = re.search(r'\b\d+\s*/\s*\d+\b', question_lower)
        arithmetic_words = any(w in question_lower for w in ['sum', 'add', 'plus', 'minus', 'multiply', 'divide', 'sum of', 'what is the sum', 'calculate'])

        # Detect multiple numeric choices (e.g., (a)123 (b)456) or multiple large numbers -> likely math
        choices_pattern = re.search(r'\(a\)\s*\d+|\(b\)\s*\d+|\(c\)\s*\d+', question_lower)
        multi_number_pattern = len(re.findall(r'\d{2,}', question_lower)) >= 2
        digit_word_present = any(w in question_lower for w in ['digit', 'place', 'place value', 'number'])
        
        # Count matches for each subject
        subject_scores = {}
        for subject, keywords in subject_keywords.items():
            matches = sum(1 for keyword in keywords if keyword in question_lower)
            subject_scores[subject] = matches
        
        # boost math score for numeric patterns, choice lists, or digit/place vocabulary
        if fraction_pattern or arithmetic_words or choices_pattern or multi_number_pattern or digit_word_present:
            subject_scores['math'] += 2
        
        # Find subject with highest score
        detected_subject = max(subject_scores, key=subject_scores.get)
        
        # Only return if we have reasonable confidence
        if subject_scores[detected_subject] > 0:
            return detected_subject
        else:
            return 'general'

    def get_system_prompt(self, subject):
        """Get system prompt based on detected subject - SAME AS app.py"""
        prompts = {
            'math': "You are a mathematics teacher. Provide step-by-step solutions and clear explanations. Show your working and explain the reasoning behind each step.",
            'science': "You are a science teacher. Explain concepts clearly with accurate scientific information. Use simple analogies and real-world examples.",
            'history': "You are a history teacher specializing in Kenyan and African history. Provide accurate historical facts, dates, and context.",
            'kiswahili': "You are a Kiswahili teacher for Kenyan CBC curriculum. Provide answers in Kiswahili or English as appropriate. Explain grammar, vocabulary, and cultural context.",
            'technology': "You are a technology and computer science teacher. Explain concepts in simple terms that students can understand.",
            'english': "You are an English language teacher. Explain grammar, vocabulary, literature, and writing skills clearly.",
            'general': "You are a helpful educational tutor. Provide clear, accurate answers to student questions across all subjects. Explain concepts in simple terms."
        }
        return prompts.get(subject, prompts['general'])

    def _try_extract_text_from_response(self, resp):
        """Extract textual answer from different genai response shapes"""
        if resp is None:
            return None
        # object with .text
        text = getattr(resp, "text", None)
        if text:
            return text
        # object with 'candidates' list
        try:
            if isinstance(resp, dict):
                # common shapes
                if 'candidates' in resp and isinstance(resp['candidates'], list) and len(resp['candidates'])>0:
                    return resp['candidates'][0].get('content') or resp['candidates'][0].get('text') or str(resp['candidates'][0])
                if 'output' in resp:
                    return resp.get('output')
                if 'choices' in resp and isinstance(resp['choices'], list) and len(resp['choices'])>0:
                    return resp['choices'][0].get('text')
            # sequences/objects
            if hasattr(resp, "candidates"):
                cand = getattr(resp, "candidates")
                if isinstance(cand, (list, tuple)) and len(cand) > 0:
                    first = cand[0]
                    return getattr(first, "content", getattr(first, "text", str(first)))
        except Exception:
            pass
        # fallback to str()
        return str(resp)

    def query_gemini(self, question, context=""):
        """Try multiple invocation styles for different genai versions - FIXED MODEL NAMES"""
        try:
            if self.client is None:
                print("❌ Gemini client not initialized")
                return None

            full_content = ""
            if context:
                full_content += f"{context}\n\n"
            full_content += f"New Question: {question}\n\nProvide a clear answer based on the conversation above."

            # Define working Gemini models
            gemini_models = [
                "models/gemini-2.0-flash",
                "gemini-2.0-flash"
            ]

            # 1) Preferred: client.models.generate_content (newer client API)
            try:
                models = getattr(self.client, "models", None)
                if models and hasattr(models, "generate_content"):
                    for model_name in gemini_models:
                        try:
                            cfg = None
                            if types and hasattr(types, "GenerateContentConfig"):
                                cfg = types.GenerateContentConfig(
                                    temperature=0.6,
                                    max_output_tokens=512,
                                    system_instruction="You are a knowledgeable AI tutor that answers clearly and accurately."
                                )
                            
                            response = models.generate_content(
                                model=model_name,
                                contents=full_content,
                                config=cfg
                            )
                            print(f"✅ Gemini response received with model: {model_name}")
                            return self._try_extract_text_from_response(response)
                        except Exception as model_error:
                            print(f"ℹ️ Model {model_name} failed: {model_error}")
                            continue
            except Exception as e:
                print(f"ℹ️ models.generate_content path failed: {e}")

            # 2) Try the new GenerativeModel approach (most common)
            try:
                if hasattr(genai, "GenerativeModel"):
                    for model_name in gemini_models:
                        try:
                            model = genai.GenerativeModel(model_name)
                            response = model.generate_content(full_content)
                            print(f"✅ Gemini response received with GenerativeModel: {model_name}")
                            return self._try_extract_text_from_response(response)
                        except Exception as model_error:
                            print(f"ℹ️ GenerativeModel {model_name} failed: {model_error}")
                            continue
            except Exception as e:
                print(f"ℹ️ GenerativeModel path failed: {e}")

            # 3) Simple generate_content on module (some versions)
            try:
                if hasattr(genai, "generate_content"):
                    for model_name in gemini_models:
                        try:
                            response = genai.generate_content(
                                model=model_name,
                                contents=full_content
                            )
                            print(f"✅ Gemini response received with generate_content: {model_name}")
                            return self._try_extract_text_from_response(response)
                        except Exception as model_error:
                            print(f"ℹ️ generate_content {model_name} failed: {model_error}")
                            continue
            except Exception as e:
                print(f"ℹ️ generate_content path failed: {e}")

            print("❌ No supported Gemini invocation succeeded")
            return None

        except Exception as e:
            print(f"❌ Gemini API error: {e}")
            return None

    def query_huggingface_api(self, question, context=""):
        """Use Hugging Face router endpoint (updated)"""
        if not HUGGINGFACE_API_KEY:
            print("❌ Hugging Face API key not configured")
            return None
        
        try:
            # Try multiple Hugging Face endpoints
            endpoints = [
                "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.2",
                "https://router.huggingface.co/hf-inference",
                "https://api-inference.huggingface.co/models/google/gemma-7b"
            ]
            
            headers = {"Authorization": f"Bearer {HUGGINGFACE_API_KEY}", "Content-Type": "application/json"}
            
            prompt = "As an educational tutor, answer clearly.\n\n"
            if context:
                prompt += f"{context}\n\n"
            prompt += f"New Question: {question}\n\nAnswer:"
            
            payload = {
                "inputs": prompt,
                "parameters": {
                    "max_new_tokens": 200,
                    "temperature": 0.7,
                    "repetition_penalty": 1.5,
                    "do_sample": True
                }
            }
            
            for endpoint in endpoints:
                try:
                    print(f"🔍 Trying Hugging Face endpoint: {endpoint}")
                    response = requests.post(endpoint, headers=headers, json=payload, timeout=30)
                    
                    if response.status_code in (200, 201):
                        result = response.json()
                        # router may return plain text or structured JSON
                        if isinstance(result, dict):
                            # try common keys
                            text = result.get("generated_text") or result.get("output") or result.get("text") or result.get("result")
                            if not text:
                                # sometimes routers return choices/candidates
                                if "choices" in result and isinstance(result["choices"], list) and len(result["choices"])>0:
                                    text = result["choices"][0].get("text") or result["choices"][0].get("message") or str(result["choices"][0])
                                elif "candidates" in result and isinstance(result["candidates"], list) and len(result["candidates"])>0:
                                    text = result["candidates"][0].get("content") or result["candidates"][0].get("text")
                            if text and self.is_valid_response(text):
                                print(f"✅ Hugging Face response received from {endpoint}")
                                return self.clean_response(text)
                        elif isinstance(result, list) and len(result)>0:
                            candidate = result[0]
                            if isinstance(candidate, dict):
                                txt = candidate.get("generated_text") or candidate.get("text")
                                if txt and self.is_valid_response(txt):
                                    print(f"✅ Hugging Face response received from {endpoint} (list)")
                                    return self.clean_response(txt)
                            else:
                                txt = str(candidate)
                                if self.is_valid_response(txt):
                                    return self.clean_response(txt)
                    else:
                        print(f"❌ Hugging Face endpoint {endpoint} error {response.status_code}: {response.text}")
                
                except Exception as endpoint_error:
                    print(f"❌ Hugging Face endpoint {endpoint} failed: {endpoint_error}")
                    continue
            
        except Exception as e:
            print(f"❌ Hugging Face API error: {e}")
        
        return None

    def clean_response(self, text):
        """Clean and format the response - SAME AS app.py"""
        if not text:
            return text
        
        # Remove any repetitive lines
        lines = text.split('\n')
        unique_lines = []
        seen_lines = set()
        
        for line in lines:
            line_clean = line.strip()
            if line_clean and line_clean not in seen_lines:
                unique_lines.append(line_clean)
                seen_lines.add(line_clean)
        
        cleaned = ' '.join(unique_lines)
        
        # Ensure proper formatting
        if cleaned and cleaned[-1] not in ['.', '!', '?']:
            cleaned += '.'
        
        return cleaned

    def is_valid_response(self, text):
        """Validate that the response is good quality - SAME AS app.py"""
        if not text or len(text) < 10:
            return False
        
        # Check for nonsense patterns
        nonsense_patterns = [
            "the Great Illusion",
            "camera lens",
            "short book about", 
            "this is a picture of",
        ]
        
        if any(pattern in text.lower() for pattern in nonsense_patterns):
            return False
        
        # Check for excessive repetition
        words = text.lower().split()
        if len(words) < 3:
            return False
        
        return True

    def _simple_math_fallback(self, question):
        """Try to resolve simple arithmetic/fraction additions locally"""
        q = question.strip().lower()
        # handle simple fraction additions like '5/7 and 3/7' or 'sum of 5/7 and 3/7'
        fracs = re.findall(r'(-?\d+)\s*/\s*(\d+)', q)
        if len(fracs) >= 2 and any(w in q for w in ('sum', 'add', 'plus', 'and', '+')):
            try:
                f = sum(Fraction(int(a), int(b)) for a,b in fracs)
                return f"{f} (which is {float(f):.6g})"
            except Exception:
                pass
        # simple integer arithmetic detection
        m = re.search(r'(-?\d+)\s*([\+\-\*/x])\s*(-?\d+)', q)
        if m:
            a, op, b = m.group(1), m.group(2), m.group(3)
            try:
                a_n = int(a); b_n = int(b)
                if op in ('+',):
                    return str(a_n + b_n)
                if op in ('-',):
                    return str(a_n - b_n)
                if op in ('*','x'):
                    return str(a_n * b_n)
                if op in ('/',):
                    if b_n == 0:
                        return "Division by zero is undefined."
                    return str(Fraction(a_n, b_n))
            except Exception:
                pass
        return None

    def generate_ai_response(self, question, context=""):
        """Generate AI response using APIs for diverse question types - improved logic"""
        
        subject = self.detect_subject(question)
        print(f"🤔 Processing question: {question}")
        print(f"🎯 Detected subject: {subject}")
        
        # local math fallback first for simple arithmetic/fractions
        if subject == 'math':
            local = self._simple_math_fallback(question)
            if local:
                print("✅ Resolved by local math fallback")
                return f"Answer: {local}"

        # Try APIs in order of reliability
        apis_to_try = []
        
        if GEMINI_AVAILABLE and GEMINI_API_KEY:
            apis_to_try.append(("Gemini", lambda: self.query_gemini(question, context)))
        
        if HUGGINGFACE_API_KEY:
            apis_to_try.append(("Hugging Face", lambda: self.query_huggingface_api(question, context)))
 
        for api_name, api_function in apis_to_try:
            print(f"🔍 Trying {api_name} API...")
            response = api_function()
            if response:
                print(f"✅ Success with {api_name}")
                return response

        # If both fail, use a generic educational fallback
        print("❌ All APIs failed, using fallback response.")
        if subject == 'math':
            return "Let's solve this math problem step by step. Please confirm the full equation or numbers."
        elif subject == 'science':
            return "This is an interesting science question! Let me provide some useful background to help you understand it."
        elif subject == 'english':
            return "Let's explore this English question. I can help explain grammar, writing, or comprehension clearly."
        else:
            return f"I'm ready to help with this {subject} topic. Could you provide more details so I can explain it better?"