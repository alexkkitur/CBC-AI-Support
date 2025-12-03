from datetime import datetime
from config.database import db
from bson import ObjectId
import json

class PDFExportService:
    def export_user_data(self, user_id: str, data_types: list, format_type: str):
        """Export user data in specified format"""
        user = db.users.find_one({'_id': ObjectId(user_id)})
        if not user:
            raise Exception("User not found")
        
        data = {}
        
        # Collect requested data
        if 'profile' in data_types:
            data['profile'] = {
                'email': user.get('email', ''),
                'full_name': user.get('full_name', ''),
                'user_type': user.get('user_type', ''),
                'created_at': str(user.get('created_at', '')),
                'xp': user.get('xp', 0)
            }
        
        if 'conversations' in data_types:
            conversations = list(db.conversations.find({'user_id': user_id}))
            data['conversations'] = []
            for conv in conversations:
                data['conversations'].append({
                    'id': str(conv['_id']),
                    'title': conv.get('title', 'Untitled'),
                    'created_at': str(conv.get('created_at', '')),
                    'message_count': len(conv.get('messages', []))
                })
        
        if 'assignments' in data_types:
            assignments = list(db.assignments.find({'user_id': user_id}))
            data['assignments'] = []
            for assignment in assignments:
                data['assignments'].append({
                    'id': str(assignment['_id']),
                    'title': assignment.get('title', ''),
                    'status': assignment.get('status', ''),
                    'created_at': str(assignment.get('created_at', ''))
                })
        
        if 'analytics' in data_types:
            analytics = db.analytics.find_one({'user_id': user_id})
            if analytics:
                data['analytics'] = {
                    'total_sessions': analytics.get('total_sessions', 0),
                    'total_time_spent': analytics.get('total_time_spent', 0)
                }
            else:
                data['analytics'] = {'total_sessions': 0, 'total_time_spent': 0}
        
        # Export in requested format
        if format_type == 'json':
            content = json.dumps(data, indent=2)
            return {
                'content': content,
                'filename': f'user_data_{datetime.now().strftime("%Y%m%d_%H%M%S")}.json',
                'content_type': 'application/json'
            }
        elif format_type == 'csv':
            content = self._to_csv(data)
            return {
                'content': content,
                'filename': f'user_data_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv',
                'content_type': 'text/csv'
            }
        elif format_type == 'pdf':
            content = self._to_html_pdf(data, user)
            return {
                'content': content,
                'filename': f'user_data_{datetime.now().strftime("%Y%m%d_%H%M%S")}.html',
                'content_type': 'text/html'
            }
        else:
            raise Exception("Unsupported format")
    
    def _to_csv(self, data):
        """Convert data to simple CSV format"""
        lines = []
        
        if 'profile' in data:
            lines.append("=== PROFILE ===")
            for key, value in data['profile'].items():
                lines.append(f"{key},{value}")
            lines.append("")
        
        if 'conversations' in data:
            lines.append("=== CONVERSATIONS ===")
            lines.append("ID,Title,Created At,Message Count")
            for conv in data['conversations']:
                lines.append(f"{conv['id']},{conv['title']},{conv['created_at']},{conv['message_count']}")
            lines.append("")
        
        if 'assignments' in data:
            lines.append("=== ASSIGNMENTS ===")
            lines.append("ID,Title,Status,Created At")
            for assignment in data['assignments']:
                lines.append(f"{assignment['id']},{assignment['title']},{assignment['status']},{assignment['created_at']}")
            lines.append("")
        
        if 'analytics' in data:
            lines.append("=== ANALYTICS ===")
            lines.append(f"Total Sessions,{data['analytics']['total_sessions']}")
            lines.append(f"Total Time Spent,{data['analytics']['total_time_spent']}")
        
        return "\n".join(lines)
    
    def _to_html_pdf(self, data, user):
        """Convert data to HTML format (can be printed as PDF)"""
        html = f"""
<!DOCTYPE html>
<html>
<head>
    <title>Data Export - {user.get('full_name', 'User')}</title>
    <style>
        body {{ font-family: Arial, sans-serif; margin: 40px; }}
        h1 {{ color: #333; }}
        h2 {{ color: #666; border-bottom: 1px solid #ccc; }}
        table {{ border-collapse: collapse; width: 100%; margin: 20px 0; }}
        th, td {{ border: 1px solid #ddd; padding: 8px; text-align: left; }}
        th {{ background-color: #f2f2f2; }}
        .export-date {{ color: #888; font-size: 14px; }}
    </style>
</head>
<body>
    <h1>Data Export for {user.get('full_name', 'User')}</h1>
    <p class="export-date">Exported on: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}</p>
"""
        
        if 'profile' in data:
            html += "<h2>Profile Information</h2><table>"
            for key, value in data['profile'].items():
                html += f"<tr><td><strong>{key.replace('_', ' ').title()}</strong></td><td>{value}</td></tr>"
            html += "</table>"
        
        if 'conversations' in data:
            html += f"<h2>Conversations ({len(data['conversations'])})</h2><table>"
            html += "<tr><th>Title</th><th>Created At</th><th>Messages</th></tr>"
            for conv in data['conversations']:
                html += f"<tr><td>{conv['title']}</td><td>{conv['created_at']}</td><td>{conv['message_count']}</td></tr>"
            html += "</table>"
        
        if 'assignments' in data:
            html += f"<h2>Assignments ({len(data['assignments'])})</h2><table>"
            html += "<tr><th>Title</th><th>Status</th><th>Created At</th></tr>"
            for assignment in data['assignments']:
                html += f"<tr><td>{assignment['title']}</td><td>{assignment['status']}</td><td>{assignment['created_at']}</td></tr>"
            html += "</table>"
        
        if 'analytics' in data:
            html += "<h2>Analytics</h2><table>"
            html += f"<tr><td><strong>Total Sessions</strong></td><td>{data['analytics']['total_sessions']}</td></tr>"
            html += f"<tr><td><strong>Total Time Spent</strong></td><td>{data['analytics']['total_time_spent']} minutes</td></tr>"
            html += "</table>"
        
        html += "</body></html>"
        return html