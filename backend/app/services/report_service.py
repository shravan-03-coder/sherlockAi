import os
import json
import uuid
import pandas as pd
from typing import Dict, Any, List
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from app.core.config import settings

class ReportGenerationService:
    @classmethod
    def generate_pdf_report(
        cls,
        report_id: str,
        title: str,
        executive_summary: str,
        findings: List[Dict[str, Any]],
        recommendations: List[Dict[str, Any]],
        dataset_name: str,
        sample_rows: List[Dict[str, Any]]
    ) -> str:
        """Generates a professional corporate PDF report with styling, tables, and recommendations."""
        output_filename = f"sherlock_report_{report_id}.pdf"
        output_path = os.path.join(settings.UPLOAD_DIR, output_filename)

        doc = SimpleDocTemplate(
            output_path,
            pagesize=letter,
            rightMargin=36,
            leftMargin=36,
            topMargin=36,
            bottomMargin=36
        )
        
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            'ReportTitle',
            parent=styles['Heading1'],
            fontSize=22,
            leading=26,
            textColor=colors.HexColor('#0F172A'),
            spaceAfter=12
        )
        subtitle_style = ParagraphStyle(
            'ReportSubtitle',
            parent=styles['Normal'],
            fontSize=11,
            leading=14,
            textColor=colors.HexColor('#64748B'),
            spaceAfter=18
        )
        heading_style = ParagraphStyle(
            'SectionHeading',
            parent=styles['Heading2'],
            fontSize=14,
            leading=18,
            textColor=colors.HexColor('#1E293B'),
            spaceBefore=14,
            spaceAfter=8
        )
        body_style = ParagraphStyle(
            'ReportBody',
            parent=styles['Normal'],
            fontSize=10,
            leading=14,
            textColor=colors.HexColor('#334155'),
            spaceAfter=6
        )

        elements = []

        # Header Title
        elements.append(Paragraph(f"SHERLOCK AI - Business Investigation Report", subtitle_style))
        elements.append(Paragraph(title, title_style))
        elements.append(Paragraph(f"<b>Dataset:</b> {dataset_name} &nbsp;|&nbsp; <b>Report ID:</b> {report_id}", subtitle_style))
        elements.append(Spacer(1, 10))

        # Executive Summary
        elements.append(Paragraph("Executive Summary", heading_style))
        for line in executive_summary.split("\n"):
            clean_line = line.strip().replace("#", "")
            if clean_line:
                elements.append(Paragraph(clean_line, body_style))
        elements.append(Spacer(1, 10))

        # Empirical Findings
        if findings:
            elements.append(Paragraph("Key Empirical Findings", heading_style))
            finding_table_data = [["#", "Finding Title", "Details", "Severity"]]
            for idx, f in enumerate(findings):
                finding_table_data.append([
                    str(idx + 1),
                    f.get("title", f"Finding {idx + 1}"),
                    f.get("description", str(f)),
                    f.get("severity", "Normal").upper()
                ])
            t = Table(finding_table_data, colWidths=[24, 130, 310, 70])
            t.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#F1F5F9')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#0F172A')),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
            ]))
            elements.append(t)
            elements.append(Spacer(1, 12))

        # Strategic Recommendations
        if recommendations:
            elements.append(Paragraph("Actionable Business Recommendations", heading_style))
            rec_table_data = [["Priority", "Recommendation", "Expected Impact"]]
            for r in recommendations:
                rec_table_data.append([
                    r.get("priority", "Immediate").upper(),
                    r.get("action", r.get("title", "Action")),
                    r.get("expected_impact", "High")
                ])
            t2 = Table(rec_table_data, colWidths=[80, 300, 154])
            t2.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#EFF6FF')),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#1E40AF')),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, -1), 9),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#BFDBFE')),
            ]))
            elements.append(t2)

        # Build PDF
        doc.build(elements)
        return output_path

    @classmethod
    def generate_excel_report(
        cls,
        report_id: str,
        title: str,
        executive_summary: str,
        findings: List[Dict[str, Any]],
        recommendations: List[Dict[str, Any]],
        sample_rows: List[Dict[str, Any]]
    ) -> str:
        """Generates a multi-tab Excel workbook with findings, recommendations, and sample data."""
        output_filename = f"sherlock_report_{report_id}.xlsx"
        output_path = os.path.join(settings.UPLOAD_DIR, output_filename)

        with pd.ExcelWriter(output_path, engine="openpyxl") as writer:
            # Sheet 1: Summary & Findings
            findings_df = pd.DataFrame(findings) if findings else pd.DataFrame([{"Summary": executive_summary}])
            findings_df.to_excel(writer, sheet_name="Findings", index=False)

            # Sheet 2: Recommendations
            if recommendations:
                rec_df = pd.DataFrame(recommendations)
                rec_df.to_excel(writer, sheet_name="Recommendations", index=False)

            # Sheet 3: Underlying Sample Records
            if sample_rows:
                sample_df = pd.DataFrame(sample_rows)
                sample_df.to_excel(writer, sheet_name="Underlying_Evidence", index=False)

        return output_path
