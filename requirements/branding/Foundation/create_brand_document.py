from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parent
sections = [
('Mission', 'To create thoughtful handmade art that turns personal stories and ideas into meaningful pieces for everyday spaces and special occasions.'),
('Vision', 'To become a trusted creative studio where people bring their ideas to life through art they feel connected to and are proud to own or give.'),
('Shared Purpose', 'We bring creativity and craftsmanship together to help people express who they are, celebrate those they love, and make their surroundings more personal.')]
values = [
('Craft with care', 'We put care into our materials, details, and finishing, treating every piece as something that matters to its owner.'),
('Make it personal', 'We listen to each customer’s story, preferences, and purpose so their artwork feels like theirs.'),
('Create with curiosity', 'We explore new ideas, techniques, and tools while keeping human creativity and handmade craftsmanship at the heart of our work.'),
('Build trust through honesty', 'We communicate clearly about pricing, materials, timelines, and what customers can expect from the finished piece.'),
('Respect every contribution', 'We value our customers, artists, and collaborators, recognizing the time, skill, and ideas each person brings.'),
('Use resources thoughtfully', 'We aim to reduce avoidable waste and make considered choices about materials and packaging as the business grows.')]

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Inches(8.27), Inches(11.69)
sec.top_margin = sec.bottom_margin = Inches(.65)
sec.left_margin = sec.right_margin = Inches(.8)
normal = doc.styles['Normal']
normal.font.name = 'Calibri'
normal.font.size = Pt(11)
normal.font.color.rgb = RGBColor(0,0,0)
normal.paragraph_format.space_after = Pt(7)
normal.paragraph_format.line_spacing = 1.08
for name, size in [('Title',26),('Heading 1',14),('Heading 2',11)]:
    st = doc.styles[name]
    st.font.name = 'Calibri'
    st.font.size = Pt(size)
    st.font.color.rgb = RGBColor(0,0,0)
    st.paragraph_format.space_before = Pt(10 if name == 'Heading 1' else 5)
    st.paragraph_format.space_after = Pt(4)
doc.add_paragraph('Dr Creative Studio', 'Title')
for heading, body in sections:
    doc.add_paragraph(heading, 'Heading 1')
    doc.add_paragraph(body)
doc.add_paragraph('Core Values', 'Heading 1')
for heading, body in values:
    doc.add_paragraph(heading, 'Heading 2')
    doc.add_paragraph(body)
doc.core_properties.title = 'Dr Creative Studio Mission Vision Shared Purpose and Core Values'
doc.core_properties.author = 'Dr Creative Studio'
output = ROOT / 'Dr Creative Studio Brand Foundations.docx'
doc.save(output)
print(output)
