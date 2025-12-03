from flask import Blueprint, request, jsonify
from routes.auth_routes import token_required
from services.analytics_service import AnalyticsService
from services.email_service import EmailService
from services.report_service import ReportService
from flask import make_response, send_file
import io

analytics_bp = Blueprint('analytics', __name__)
analytics_service = AnalyticsService()
email_service = EmailService()
report_service = ReportService()

@analytics_bp.route('/parent', methods=['GET'])
@token_required
def get_parent_analytics():
    """Get parent analytics dashboard data"""
    try:
        user_email = request.current_user['email']
        time_range = request.args.get('range', 'monthly')
        
        analytics_data = analytics_service.get_parent_analytics(user_email, time_range)
        return jsonify(analytics_data)
        
    except Exception as e:
        print(f"Analytics error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to fetch analytics data'}), 500

@analytics_bp.route('/report', methods=['GET'])
@token_required
def download_progress_report():
    """Download progress report as PDF"""
    try:
        user_email = request.current_user['email']
        time_range = request.args.get('range', 'monthly')
        
        # This would generate and return a PDF report
        # For now, return a mock response
        return jsonify({
            'success': True,
            'message': 'Report generation endpoint - PDF creation would be implemented here',
            'download_url': f'/api/analytics/report/download/{user_email}'
        })
        
    except Exception as e:
        print(f"Report generation error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to generate report'}), 500


@analytics_bp.route('/report/download/<user_email>', methods=['GET'])
@token_required
def download_report_file(user_email):
    """Return a JSON report as a downloadable file for the authenticated user"""
    try:
        # Ensure the current user is requesting their own report
        if request.current_user['email'] != user_email:
            return jsonify({'error': 'Forbidden'}), 403

        time_range = request.args.get('range', 'monthly')
        fmt = request.args.get('format', 'pdf').lower()
        report = analytics_service.get_parent_analytics(user_email, time_range)

        if fmt == 'csv':
            csv_bytes = report_service.generate_csv_bytes(report)
            return send_file(io.BytesIO(csv_bytes), as_attachment=True, download_name=f'learning-report-{user_email}.csv', mimetype='text/csv')
        else:
            # default: PDF
            pdf_bytes = report_service.generate_pdf_bytes(report)
            return send_file(io.BytesIO(pdf_bytes), as_attachment=True, download_name=f'learning-report-{user_email}.pdf', mimetype='application/pdf')
    except Exception as e:
        print(f"Download file error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to prepare download'}), 500


@analytics_bp.route('/report/email', methods=['POST'])
@token_required
def email_report():
    """Generate analytics report and email it to the specified recipient"""
    try:
        body = request.get_json() or {}
        time_range = body.get('range', 'monthly')
        to_email = body.get('to')

        if not to_email:
            return jsonify({'error': 'Missing recipient email (to)'}), 400

        user_email = request.current_user['email']
        report = analytics_service.get_parent_analytics(user_email, time_range)

        # Compose a simple HTML email and attach a PDF
        subject = f"Learning Report ({time_range}) for {user_email}"
        html_body = f"<h3>Learning Report ({time_range})</h3><p>Please find the attached PDF report.</p>"

        pdf_bytes = report_service.generate_pdf_bytes(report)
        sent = email_service.send_email_with_attachment(to_email, subject, html_body, pdf_bytes, f'learning-report-{user_email}.pdf')
        if not sent:
            return jsonify({'error': 'Failed to send email'}), 500

        return jsonify({'success': True, 'message': f'Report emailed to {to_email}'})
    except Exception as e:
        print(f"Email report error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': 'Failed to send report email'}), 500

@analytics_bp.route('/study-behavior', methods=['GET'])
@token_required
def get_study_behavior():
    """Get detailed study behavior analytics"""
    try:
        user_email = request.current_user['email']
        behavior_data = analytics_service.get_study_behavior(user_email)
        return jsonify(behavior_data)
        
    except Exception as e:
        print(f"Study behavior error: {e}")
        return jsonify({'error': 'Failed to fetch study behavior data'}), 500
