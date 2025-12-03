import json
import csv
import io
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from config.database import db
from bson import ObjectId

class DataExportService:
    def export_user_data(self, user_id: str, data_types: list, format_type: str):
        """Export user data in specified format"""
        user = db.users.find_one({'_id': ObjectId(user_id)})
        if not user:
            raise Exception("User not found")
        
        data = {}
        
        # Collect requested data
        if 'profile' in data_types:
            data['profile'] = self._get_profile_data(user)
        
        if 'conversations' in data_types:
            data['conversations'] = self._get_conversations_data(user_id)
        
        if 'assignments' in data_types:
            data['assignments'] = self._get_assignments_data(user_id)
        
        if 'analytics' in data_types:
            data['analytics'] = self._get_analytics_data(user_id)
        
        # Export in requested format
        if format_type == 'json':
            return self._export_json(data)
        elif format_type == 'csv':
            return self._export_csv(data)
        elif format_type == 'pdf':
            return self._export_pdf(data, user)
        else:
            raise Exception("Unsupported format")
    
    def _get_profile_data(self, user: dict):
        """Get user profile data"""
        return {
            'email': user.get('email'),
            'full_name': user.get('full_name'),
            'user_type': user.get('user_type'),
            'created_at': user.get('created_at').isoformat() if user.get('created_at') else None,
            'xp': user.get('xp', 0),
            'two_factor_enabled': user.get('two_factor_enabled', False)
        }
    
    def _get_conversations_data(self, user_id: str):
        """Get user conversation history"""
        conversations = list(db.conversations.find({'user_id': user_id}))
        
        result = []
        for conv in conversations:
            result.append({
                'id': str(conv['_id']),
                'title': conv.get('title', 'Untitled'),
                'created_at': conv.get('created_at').isoformat() if conv.get('created_at') else None,
                'messages': conv.get('messages', [])
            })
        
        return result
    
    def _get_assignments_data(self, user_id: str):
        """Get user assignments and submissions"""
        assignments = list(db.assignments.find({'user_id': user_id}))
        
        result = []
        for assignment in assignments:
            result.append({
                'id': str(assignment['_id']),
                'title': assignment.get('title'),
                'description': assignment.get('description'),
                'status': assignment.get('status'),
                'created_at': assignment.get('created_at').isoformat() if assignment.get('created_at') else None,
                'submitted_at': assignment.get('submitted_at').isoformat() if assignment.get('submitted_at') else None,
                'grade': assignment.get('grade')
            })
        
        return result
    
    def _get_analytics_data(self, user_id: str):
        """Get user analytics data"""
        analytics = db.analytics.find_one({'user_id': user_id})
        
        if not analytics:
            return {}
        
        return {
            'total_sessions': analytics.get('total_sessions', 0),
            'total_time_spent': analytics.get('total_time_spent', 0),
            'subjects_studied': analytics.get('subjects_studied', []),
            'performance_metrics': analytics.get('performance_metrics', {}),
            'last_activity': analytics.get('last_activity').isoformat() if analytics.get('last_activity') else None
        }
    
    def _export_json(self, data: dict):
        """Export data as JSON"""
        json_data = json.dumps(data, indent=2, default=str)
        
        return {
            'content': json_data,
            'filename': f'user_data_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json',
            'content_type': 'application/json'
        }
    
    def _export_csv(self, data: dict):
        """Export data as CSV (flattened)"""
        output = io.StringIO()
        
        # Write profile data
        if 'profile' in data:
            output.write("=== PROFILE DATA ===\n")
            writer = csv.writer(output)
            for key, value in data['profile'].items():
                writer.writerow([key, str(value) if value is not None else ''])
            output.write("\n")
        
        # Write conversations summary
        if 'conversations' in data:
            output.write("=== CONVERSATIONS ===\n")
            writer = csv.writer(output)
            writer.writerow(['ID', 'Title', 'Created At', 'Message Count'])
            for conv in data['conversations']:
                writer.writerow([
                    conv['id'],
                    conv['title'] or '',
                    conv['created_at'] or '',
                    len(conv['messages'])
                ])
            output.write("\n")
        
        # Write assignments
        if 'assignments' in data:
            output.write("=== ASSIGNMENTS ===\n")
            writer = csv.writer(output)
            writer.writerow(['ID', 'Title', 'Status', 'Created At', 'Grade'])
            for assignment in data['assignments']:
                writer.writerow([
                    assignment['id'],
                    assignment['title'] or '',
                    assignment['status'] or '',
                    assignment['created_at'] or '',
                    assignment.get('grade', 'N/A')
                ])
            output.write("\n")
        
        csv_content = output.getvalue()
        output.close()
        
        return {
            'content': csv_content,
            'filename': f'user_data_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv',
            'content_type': 'text/csv'
        }
    
    def _export_pdf(self, data: dict, user: dict):
        """Export data as PDF"""
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        styles = getSampleStyleSheet()
        story = []
        
        # Title
        title = Paragraph(f"Data Export for {user.get('full_name', 'User')}", styles['Title'])
        story.append(title)
        story.append(Spacer(1, 12))
        
        # Export date
        export_date = Paragraph(f"Exported on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", styles['Normal'])
        story.append(export_date)
        story.append(Spacer(1, 12))
        
        # Profile data
        if 'profile' in data:
            story.append(Paragraph("Profile Information", styles['Heading2']))
            for key, value in data['profile'].items():
                story.append(Paragraph(f"<b>{key.replace('_', ' ').title()}:</b> {value}", styles['Normal']))
            story.append(Spacer(1, 12))
        
        # Conversations summary
        if 'conversations' in data:
            story.append(Paragraph("Conversations Summary", styles['Heading2']))
            story.append(Paragraph(f"Total conversations: {len(data['conversations'])}", styles['Normal']))
            story.append(Spacer(1, 12))
        
        # Assignments summary
        if 'assignments' in data:
            story.append(Paragraph("Assignments Summary", styles['Heading2']))
            story.append(Paragraph(f"Total assignments: {len(data['assignments'])}", styles['Normal']))
            story.append(Spacer(1, 12))
        
        # Analytics
        if 'analytics' in data and data['analytics']:
            story.append(Paragraph("Analytics Summary", styles['Heading2']))
            analytics = data['analytics']
            story.append(Paragraph(f"Total sessions: {analytics.get('total_sessions', 0)}", styles['Normal']))
            story.append(Paragraph(f"Total time spent: {analytics.get('total_time_spent', 0)} minutes", styles['Normal']))
            story.append(Spacer(1, 12))
        
        doc.build(story)
        pdf_content = buffer.getvalue()
        buffer.close()
        
        return {
            'content': pdf_content,
            'filename': f'user_data_{datetime.now().strftime("%Y%m%d_%H%M%S")}.pdf',
            'content_type': 'application/pdf'
        }