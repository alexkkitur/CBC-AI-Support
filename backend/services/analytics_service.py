import datetime
from config.database import db

class AnalyticsService:
    def get_parent_analytics(self, user_email, time_range='monthly'):
        """Generate comprehensive analytics data for parent dashboard"""
        
        # Calculate date range based on time_range parameter
        end_date = datetime.datetime.utcnow()
        if time_range == 'weekly':
            start_date = end_date - datetime.timedelta(days=7)
        elif time_range == 'monthly':
            start_date = end_date - datetime.timedelta(days=30)
        else:  # quarterly
            start_date = end_date - datetime.timedelta(days=90)
        
        # Get user's assignment history
        assignments = list(db.assignments.find({
            "user_email": user_email,
            "timestamp": {"$gte": start_date}
        }).sort("timestamp", -1))
        
        # Calculate basic statistics
        total_study_time = self._calculate_total_study_time(assignments)
        completed_tasks = len(assignments)
        subjects_covered = len(set(assignment.get('subject', 'general') for assignment in assignments))
        ai_interactions = completed_tasks
        
        # Generate study behavior insights
        study_behavior = self._analyze_study_behavior(assignments)
        
        # Generate AI insights
        insights = self._generate_ai_insights(assignments, study_behavior)
        
        # Extract consistency score as number for main display
        consistency_score = int(study_behavior['consistencyScore'].replace('%', ''))
        
        return {
            'totalStudyTime': total_study_time,
            'completedTasks': completed_tasks,
            'subjectsCovered': subjects_covered,
            'aiInteractions': ai_interactions,
            'consistencyScore': consistency_score,
            'studyBehavior': study_behavior,
            'insights': insights,
            'timeRange': time_range,
            'period': {
                'start': start_date.isoformat(),
                'end': end_date.isoformat()
            }
        }
    
    def _calculate_total_study_time(self, assignments):
        """Estimate total study time based on assignment complexity"""
        total_minutes = 0
        for assignment in assignments:
            # Simple estimation based on response length and subject
            response_length = len(assignment.get('response', ''))
            subject = assignment.get('subject', 'general')
            
            if subject == 'math':
                base_time = 15  # minutes for math problems
            elif subject == 'science':
                base_time = 12
            elif subject == 'english':
                base_time = 10
            else:
                base_time = 8
            
            # Adjust based on response length
            if response_length > 500:
                base_time += 10
            elif response_length > 200:
                base_time += 5
            
            total_minutes += base_time
        
        hours = total_minutes // 60
        minutes = total_minutes % 60
        return f"{hours}h {minutes}m"
    
    def _analyze_study_behavior(self, assignments):
        """Analyze study patterns and behavior"""
        if not assignments:
            return {
                'mostActiveTime': 'Evening',
                'preferredSubjects': 'Math, Science',
                'avgSessionLength': '45 mins',
                'consistencyScore': '85%'
            }
        
        # Analyze most active time (simplified)
        time_slots = {'Morning': 0, 'Afternoon': 0, 'Evening': 0, 'Night': 0}
        for assignment in assignments:
            hour = assignment.get('timestamp', datetime.datetime.utcnow()).hour
            if 5 <= hour < 12:
                time_slots['Morning'] += 1
            elif 12 <= hour < 17:
                time_slots['Afternoon'] += 1
            elif 17 <= hour < 22:
                time_slots['Evening'] += 1
            else:
                time_slots['Night'] += 1
        
        most_active_time = max(time_slots, key=time_slots.get)
        
        # Analyze subject preferences
        subject_counts = {}
        for assignment in assignments:
            subject = assignment.get('subject', 'general')
            subject_counts[subject] = subject_counts.get(subject, 0) + 1
        
        preferred_subjects = sorted(subject_counts.items(), key=lambda x: x[1], reverse=True)[:2]
        preferred_subjects_str = ', '.join([subject.capitalize() for subject, _ in preferred_subjects])
        
        # Calculate consistency score based on assignments
        if assignments:
            print(f"📊 Calculating consistency for {len(assignments)} assignments")
            
            # Simple but effective consistency calculation
            # Base score on number of assignments and frequency
            assignment_count = len(assignments)
            
            if assignment_count >= 20:
                consistency_score = 85
            elif assignment_count >= 15:
                consistency_score = 75
            elif assignment_count >= 10:
                consistency_score = 65
            elif assignment_count >= 5:
                consistency_score = 55
            else:
                consistency_score = max(30, assignment_count * 10)
            
            print(f"📈 Consistency score calculated: {consistency_score}%")
        else:
            consistency_score = 0
            print("📉 No assignments found, consistency = 0%")
        
        return {
            'mostActiveTime': most_active_time,
            'preferredSubjects': preferred_subjects_str,
            'avgSessionLength': '45 mins',  # Simplified
            'consistencyScore': f'{consistency_score}%'
        }
    
    def _generate_ai_insights(self, assignments, study_behavior):
        """Generate AI-powered insights based on study data"""
        insights = []
        
        if not assignments:
            insights.append({
                'icon': 'lightbulb',
                'type': 'info',
                'title': 'Welcome to Learning Analytics!',
                'description': 'Start using the AI tutor to see personalized insights and recommendations.'
            })
            return insights
        
        # Insight 1: Study consistency
        consistency = int(study_behavior['consistencyScore'].replace('%', ''))
        if consistency >= 80:
            insights.append({
                'icon': 'star',
                'type': 'success',
                'title': 'Excellent Consistency!',
                'description': f'Your child maintains {consistency}% study consistency. This regular practice leads to better retention.'
            })
        elif consistency >= 60:
            insights.append({
                'icon': 'check-circle',
                'type': 'warning',
                'title': 'Good Study Habits',
                'description': f'With {consistency}% consistency, establishing a fixed study time could further improve results.'
            })
        else:
            insights.append({
                'icon': 'clock',
                'type': 'info',
                'title': 'Build Consistent Routine',
                'description': f'Current {consistency}% consistency. Try setting a daily study schedule to build better habits.'
            })
        
        # Insight 2: Subject balance
        subjects = study_behavior['preferredSubjects'].split(', ')
        if len(subjects) >= 3:
            insights.append({
                'icon': 'books',
                'type': 'success',
                'title': 'Well-Rounded Learning',
                'description': 'Great subject variety! This balanced approach supports comprehensive development.'
            })
        else:
            insights.append({
                'icon': 'book',
                'type': 'info',
                'title': 'Explore New Subjects',
                'description': f'Focusing on {", ".join(subjects)}. Consider exploring other subjects for broader knowledge.'
            })
        
        # Insight 3: Study time optimization
        active_time = study_behavior['mostActiveTime']
        if active_time in ['Morning', 'Afternoon']:
            insights.append({
                'icon': 'sun',
                'type': 'success',
                'title': 'Optimal Study Timing',
                'description': f'Studying in the {active_time.lower()} aligns with natural energy peaks for better focus.'
            })
        else:
            insights.append({
                'icon': 'moon',
                'type': 'warning',
                'title': 'Consider Earlier Study Times',
                'description': f'{active_time} study sessions are effective, but morning hours often yield better retention.'
            })
        
        return insights
    
    def get_study_behavior(self, user_email):
        """Get detailed study behavior analysis"""
        assignments = list(db.assignments.find({
            "user_email": user_email
        }).sort("timestamp", -1).limit(50))
        
        return self._analyze_study_behavior(assignments)
