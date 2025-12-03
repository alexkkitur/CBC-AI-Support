import io
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
import csv

class ReportService:
    def generate_pdf_bytes(self, report: dict) -> bytes:
        """Generate a simple PDF from the report dict and return bytes."""
        buffer = io.BytesIO()
        c = canvas.Canvas(buffer, pagesize=letter)
        width, height = letter
        x = 40
        y = height - 40
        title = report.get('timeRange', 'Report') + ' Learning Report'
        c.setFont('Helvetica-Bold', 16)
        c.drawString(x, y, title)
        y -= 30

        c.setFont('Helvetica', 10)
        def write_line(key, value):
            nonlocal y
            text = f"{key}: {value}"
            c.drawString(x, y, text)
            y -= 14
            if y < 60:
                c.showPage()
                y = height - 40
                c.setFont('Helvetica', 10)

        # Basic summary
        summary_keys = ['totalStudyTime', 'completedTasks', 'subjectsCovered', 'aiInteractions']
        for k in summary_keys:
            write_line(k, report.get(k, 'N/A'))

        write_line('Period Start', report.get('period', {}).get('start', ''))
        write_line('Period End', report.get('period', {}).get('end', ''))
        y -= 6

        # Study behavior
        study = report.get('studyBehavior', {})
        if study:
            c.setFont('Helvetica-Bold', 12)
            c.drawString(x, y, 'Study Behavior:')
            y -= 16
            c.setFont('Helvetica', 10)
            for k, v in study.items():
                write_line(k, v)
            y -= 6

        # Insights
        insights = report.get('insights', [])
        if insights:
            c.setFont('Helvetica-Bold', 12)
            c.drawString(x, y, 'Insights:')
            y -= 16
            c.setFont('Helvetica', 10)
            for ins in insights:
                write_line(ins.get('title', ''), ins.get('description', ''))
                y -= 4

        c.save()
        buffer.seek(0)
        return buffer.read()

    def generate_csv_bytes(self, report: dict) -> bytes:
        """Generate a CSV representation of the report and return bytes."""
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(['Key', 'Value'])
        # Flatten simple fields
        for k, v in report.items():
            if isinstance(v, (str, int, float)):
                writer.writerow([k, v])
        # study behavior
        study = report.get('studyBehavior', {})
        for k, v in study.items():
            writer.writerow([f'studyBehavior.{k}', v])
        # insights
        insights = report.get('insights', [])
        for i, ins in enumerate(insights, start=1):
            writer.writerow([f'insight.{i}.title', ins.get('title')])
            writer.writerow([f'insight.{i}.description', ins.get('description')])

        return buffer.getvalue().encode('utf-8')
