import json
from datetime import datetime
from config.database import db
from bson import ObjectId

class SimpleDataExportService:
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