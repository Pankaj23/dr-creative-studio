from pathlib import Path
from docx import Document
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from xml.sax.saxutils import escape
from pypdf import PdfReader

root = Path(__file__).resolve().parent
pdfmetrics.registerFont(TTFont('BrandBody', 'C:/Windows/Fonts/calibri.ttf'))
pdfmetrics.registerFont(TTFont('BrandBold', 'C:/Windows/Fonts/calibrib.ttf'))
styles = {
    'Title': ParagraphStyle('Title',fontName='BrandBold',fontSize=26,leading=31,spaceAfter=18),
    'Heading 1': ParagraphStyle('Section',fontName='BrandBold',fontSize=13,leading=17,spaceBefore=10,spaceAfter=5,keepWithNext=True),
    'Heading 2': ParagraphStyle('Value',fontName='BrandBold',fontSize=11,leading=14,spaceBefore=6,spaceAfter=2,keepWithNext=True),
    'Normal': ParagraphStyle('Body',fontName='BrandBody',fontSize=11,leading=14.5,spaceAfter=5),
}
source = Document(root / 'Dr Creative Studio Brand Foundations.docx')
story = [Paragraph(escape(p.text), styles[p.style.name]) for p in source.paragraphs if p.text]
out = root / 'Dr Creative Studio Brand Foundations.pdf'
SimpleDocTemplate(str(out),pagesize=A4,rightMargin=55,leftMargin=55,topMargin=42,bottomMargin=42,title='Dr Creative Studio Mission Vision Shared Purpose and Core Values',author='Dr Creative Studio').build(story)
reader = PdfReader(out)
text = ' '.join(p.extract_text() for p in reader.pages)
for p in source.paragraphs:
    if p.text:
        assert ' '.join(p.text.split()) in ' '.join(text.split()), p.text
print(f'{out}\nPages: {len(reader.pages)}\nAll supplied text verified')
