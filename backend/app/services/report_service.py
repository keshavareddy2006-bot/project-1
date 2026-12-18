from pathlib import Path
from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Image as RLImage,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.models.db_models import Assessment


def generate_pdf_report(assessment: Assessment, output_path: Path) -> Path:
    """Generate a professional PDF disaster assessment report using ReportLab."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(output_path),
        pagesize=letter,
        rightMargin=0.6 * inch,
        leftMargin=0.6 * inch,
        topMargin=0.6 * inch,
        bottomMargin=0.6 * inch,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Heading1"],
        fontSize=16,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=6,
    )
    subtitle_style = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#475569"),
        spaceAfter=12,
    )
    section_style = ParagraphStyle(
        "SectionHeader",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=colors.HexColor("#1E3A8A"),
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "BodyTextCustom",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13,
        textColor=colors.HexColor("#1E293B"),
    )
    warn_style = ParagraphStyle(
        "WarnBanner",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13,
        backColor=colors.HexColor("#FEF3C7"),
        borderColor=colors.HexColor("#D97706"),
        borderWidth=1,
        borderPadding=6,
        textColor=colors.HexColor("#92400E"),
    )

    story = []

    story.append(
        Paragraph(
            "AI-Powered Disaster Damage Detection and Assessment System Using Satellite Imagery",
            title_style,
        )
    )
    story.append(
        Paragraph(
            f"Assessment Report #{assessment.id} &nbsp;|&nbsp; {assessment.title}",
            subtitle_style,
        )
    )

    if assessment.is_demo:
        story.append(
            Paragraph(
                "<b>DEMONSTRATION MODE NOTICE:</b> This report was generated using synthetic demonstration satellite imagery and computer-vision estimates. It does not represent a real-world disaster event.",
                warn_style,
            )
        )
        story.append(Spacer(1, 10))

    # 1. Assessment Metadata
    story.append(Paragraph("1. Assessment Overview &amp; Image Information", section_style))
    pre_meta = assessment.pre_image_meta or {}
    post_meta = assessment.post_image_meta or {}
    created_str = assessment.created_at.strftime("%Y-%m-%d %H:%M UTC") if assessment.created_at else "N/A"

    overview_data = [
        ["Field", "Value", "Field", "Value"],
        ["Disaster Type", assessment.disaster_type, "Assessment Date", created_str],
        ["Location", assessment.location_name, "Execution Mode", "Demo Mode" if assessment.is_demo else "Uploaded Imagery"],
        ["AI Pipeline", assessment.ai_mode[:42], "Alignment Check", f"{'PASSED' if assessment.alignment_passed else 'FAILED'} ({assessment.alignment_score:.2f})"],
        ["Pre-Image", f"{pre_meta.get('width', '?')}x{pre_meta.get('height', '?')} ({pre_meta.get('format', '?')})", "Post-Image", f"{post_meta.get('width', '?')}x{post_meta.get('height', '?')} ({post_meta.get('format', '?')})"],
    ]
    overview_table = Table(overview_data, colWidths=[1.3 * inch, 2.3 * inch, 1.3 * inch, 2.3 * inch])
    overview_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("BACKGROUND", (0, 1), (0, -1), colors.HexColor("#F1F5F9")),
                ("BACKGROUND", (2, 1), (2, -1), colors.HexColor("#F1F5F9")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(overview_table)
    story.append(Spacer(1, 8))

    # 2. Building Detection & Damage Classification Statistics
    story.append(Paragraph("2. Building Damage Classification Summary", section_style))
    total = max(assessment.total_buildings, 1)
    dmg_data = [
        ["Category", "Severity Label", "Count", "Share (%)"],
        ["GREEN", "No Visible Damage", str(assessment.undamaged_count), f"{assessment.undamaged_count / total * 100:.1f}%"],
        ["YELLOW", "Minor Damage", str(assessment.minor_damage_count), f"{assessment.minor_damage_count / total * 100:.1f}%"],
        ["ORANGE", "Moderate Damage", str(assessment.moderate_damage_count), f"{assessment.moderate_damage_count / total * 100:.1f}%"],
        ["RED", "Severe Damage", str(assessment.severe_damage_count), f"{assessment.severe_damage_count / total * 100:.1f}%"],
        ["TOTAL", "All Detected Structures", str(assessment.total_buildings), "100.0%"],
    ]
    dmg_table = Table(dmg_data, colWidths=[1.4 * inch, 2.6 * inch, 1.4 * inch, 1.8 * inch])
    dmg_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F172A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
                ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#E2E8F0")),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("ALIGN", (2, 1), (-1, -1), "CENTER"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(dmg_table)
    story.append(Spacer(1, 10))

    # Bar chart of damage counts
    drawing = Drawing(460, 145)
    chart = VerticalBarChart()
    chart.x = 45
    chart.y = 25
    chart.height = 100
    chart.width = 380
    chart.data = [[
        assessment.undamaged_count,
        assessment.minor_damage_count,
        assessment.moderate_damage_count,
        assessment.severe_damage_count,
    ]]
    chart.categoryAxis.categoryNames = ["No Damage", "Minor", "Moderate", "Severe"]
    chart.valueAxis.valueMin = 0
    chart.valueAxis.valueMax = max(
        5,
        assessment.undamaged_count,
        assessment.minor_damage_count,
        assessment.moderate_damage_count,
        assessment.severe_damage_count,
    ) + 2
    chart.bars[0].fillColor = colors.HexColor("#1D4ED8")
    drawing.add(chart)
    story.append(drawing)
    story.append(Spacer(1, 8))

    # 3. Priority Zones
    story.append(Paragraph("3. Spatial Priority Zones (Preliminary AI Estimates)", section_style))
    zone_rows = [["Zone", "Sector Name", "Priority Level", "Structures", "Severe", "Moderate", "Damage Index"]]
    for z in assessment.zones:
        zone_rows.append([
            z.zone_code,
            z.name,
            z.priority_level,
            str(z.building_count),
            str(z.severe_count),
            str(z.moderate_count),
            f"{z.damage_ratio:.2f}",
        ])
    zone_table = Table(zone_rows, colWidths=[0.9 * inch, 1.6 * inch, 1.1 * inch, 0.9 * inch, 0.8 * inch, 0.9 * inch, 1.0 * inch])
    zone_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("ALIGN", (2, 1), (-1, -1), "CENTER"),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(zone_table)
    story.append(Spacer(1, 10))

    # 4. Visual Summary Image (if available)
    if assessment.damage_overlay_image_path and Path(assessment.damage_overlay_image_path).exists():
        story.append(Paragraph("4. Annotated Damage Classification Overlay", section_style))
        story.append(
            RLImage(
                assessment.damage_overlay_image_path,
                width=5.4 * inch,
                height=3.4 * inch,
                kind="proportional",
            )
        )
        story.append(Spacer(1, 10))

    # 5. AI Limitations & Human Verification Recommendations
    story.append(Paragraph("5. AI Assessment Limitations &amp; Human Verification Recommendations", section_style))
    limitations = (
        "• <b>Preliminary Estimates Only:</b> All building detections, damage severity classifications (GREEN/YELLOW/ORANGE/RED), "
        "and priority zones are automated computer-vision estimates and require verification by trained human analysts.<br/>"
        "• <b>Not Verified Rescue Instructions:</b> Priority zones highlight areas of higher visual change; they must NOT be treated "
        "as verified search-and-rescue directives or ground-truth structural safety clearances.<br/>"
        "• <b>Imagery Constraints:</b> Cloud cover, shadows, seasonal vegetation shifts, sensor angle differences, and non-georeferenced "
        "crops can affect change-detection accuracy.<br/>"
        "• <b>Recommended Next Steps:</b> Cross-check high-priority sectors with ground reports, higher-resolution aerial surveys, "
        "and local emergency management authorities."
    )
    story.append(Paragraph(limitations, body_style))

    doc.build(story)
    return output_path
