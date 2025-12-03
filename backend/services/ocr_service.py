# services/ocr_service.py
import pytesseract
from PIL import Image
import io
import os
import subprocess

# Set the absolute path to tesseract
pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

class OCRService:
    def __init__(self):
        self.tesseract_available = self._check_tesseract_availability()
    
    def _check_tesseract_availability(self):
        """Check if Tesseract is accessible"""
        try:
            pytesseract.get_tesseract_version()
            print("✅ Tesseract OCR is available")
            return True
        except Exception as e:
            print(f"❌ Tesseract OCR is not available: {e}")
            return False
    
    def extract_text_from_image(self, image_data):
        """
        Extract text from image data
        
        Args:
            image_data: Binary image data from file upload
            
        Returns:
            dict: {'success': bool, 'text': str, 'error': str}
        """
        if not self.tesseract_available:
            return {
                'success': False,
                'error': 'Tesseract OCR is not available. Please install Tesseract to enable image text extraction.',
                'text': ''
            }
        
        try:
            # Open and validate image
            image = Image.open(io.BytesIO(image_data))
            
            # Convert to RGB if necessary (Tesseract works better with RGB)
            if image.mode != 'RGB':
                image = image.convert('RGB')
            
            # Perform OCR with optimized settings
            text = pytesseract.image_to_string(
                image,
                config='--psm 6 -c tessedit_char_whitelist=0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,!?;:()[]{}@#$%^&*+-/= '
            )
            
            # Clean up the extracted text
            cleaned_text = self._clean_extracted_text(text)
            
            if not cleaned_text:
                return {
                    'success': False,
                    'error': 'No text could be extracted from the image. Please ensure the image contains clear, readable text.',
                    'text': ''
                }
            
            return {
                'success': True,
                'text': cleaned_text,
                'error': None
            }
            
        except Exception as e:
            print(f"OCR processing error: {e}")
            return {
                'success': False,
                'text': '',
                'error': f'OCR processing failed: {str(e)}'
            }
    
    def _clean_extracted_text(self, text):
        """Clean and format the extracted OCR text"""
        if not text:
            return ""
        
        # Remove extra whitespace and normalize line breaks
        lines = [line.strip() for line in text.split('\n') if line.strip()]
        cleaned_text = ' '.join(lines)
        
        # Remove multiple consecutive spaces
        cleaned_text = ' '.join(cleaned_text.split())

        # Heuristic: segment concatenated words from OCR when long runs without spaces are found
        def segment_concatenated(token: str):
            # quick checks
            if len(token) < 6 or not token.isalpha():
                return token

            # small dictionary of common words and curriculum keywords to help segmentation
            common = {
                'what','is','the','place','value','of','digit','in','number','find','calculate','sum','difference',
                'multiply','divide','solve','equation','which','answer','for','and','or','a','b','c','d','whatisthe',
                'what','how','many','per','cent','percentage'
            }

            token_l = token.lower()

            parts = []
            i = 0
            n = len(token_l)
            # greedy longest-match segmentation using the common set
            while i < n:
                match = None
                # try longest next chunk
                for j in range(n, i, -1):
                    cand = token_l[i:j]
                    if cand in common:
                        match = token[i:j]
                        parts.append(match)
                        i = j
                        break
                if match is None:
                    # if no common word matches, try to split at vowels to make words smaller
                    # advance by 4 as fallback chunk size to avoid infinite loops
                    next_i = min(i + 4, n)
                    parts.append(token[i:next_i])
                    i = next_i

            # if segmentation produced meaningful split (more than one part), join
            if len(parts) > 1:
                return ' '.join(parts)
            return token

        tokens = cleaned_text.split()
        segmented_tokens = [segment_concatenated(t) for t in tokens]
        final_text = ' '.join(segmented_tokens)

        return final_text.strip()
    
    def get_supported_formats(self):
        """Get supported image formats"""
        return {
            'formats': ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'tiff'],
            'max_size_mb': 16
        }