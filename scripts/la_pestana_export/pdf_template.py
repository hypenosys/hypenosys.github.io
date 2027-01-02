from lxml import html
from reportlab import rl_config
rl_config.invariant=1
import sys
from reportlab.lib import colors
from reportlab.lib.pagesizes import A5
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, Preformatted, Table, TableStyle, KeepTogether, LongTable
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from xml.sax.saxutils import escape, quoteattr
from pathlib import Path
import re
p=Path(sys.argv[1]); TITLE,SUB,VOL,VERSION=sys.argv[2:6]
fonts=Path('/usr/share/fonts/truetype/dejavu')
for name,f in [('Book','DejaVuSerif.ttf'),('BookBold','DejaVuSerif-Bold.ttf'),('BookItalic','DejaVuSerif-Italic.ttf'),('BookBoldItalic','DejaVuSerif-BoldItalic.ttf'),('Sans','DejaVuSans.ttf'),('SansBold','DejaVuSans-Bold.ttf'),('Mono','DejaVuSansMono.ttf')]:
 pdfmetrics.registerFont(TTFont(name,str(fonts/f)))
pdfmetrics.registerFontFamily('Book',normal='Book',bold='BookBold',italic='BookItalic',boldItalic='BookBoldItalic')
pdfmetrics.registerFontFamily('Sans',normal='Sans',bold='SansBold',italic='Sans',boldItalic='SansBold')
INK=colors.HexColor('#242b26'); ACC=colors.HexColor('#725247'); MUT=colors.HexColor('#626962'); PAPER=colors.HexColor('#f2eee4')
W,H=A5; L,R,T,B=43,43,47,45; WIDTH=W-L-R
base=dict(fontName='Book',fontSize=10.2,leading=14.5,textColor=INK,spaceAfter=7.5,splitLongWords=True)
S=ParagraphStyle('Body',**base)
h1=ParagraphStyle('Chapter',fontName='BookBold',fontSize=21,leading=26,textColor=INK,spaceBefore=13,spaceAfter=16,keepWithNext=True)
h2=ParagraphStyle('Sub',fontName='SansBold',fontSize=11.4,leading=15,textColor=ACC,spaceBefore=14,spaceAfter=7,keepWithNext=True)
small=ParagraphStyle('Small',fontName='Book',fontSize=8.8,leading=12.3,spaceAfter=6,textColor=INK,splitLongWords=True)
liststyle=ParagraphStyle('List',parent=S,leftIndent=13,firstLineIndent=-10)
tablefont=ParagraphStyle('Table',fontName='Book',fontSize=8.3,leading=10.8,spaceAfter=0,textColor=INK,splitLongWords=True)
tablehead=ParagraphStyle('TableHead',parent=tablefont,fontName='SansBold',textColor=colors.white)
note=ParagraphStyle('Note',parent=small,leftIndent=16,firstLineIndent=-16)
mutestyle=ParagraphStyle('Mut',parent=small,fontName='Sans',textColor=MUT)
root=html.fragment_fromstring((p/'vol3.html').read_text(),create_parent='div')
def norm(t): return re.sub(r'\s+',' ',t or '')
def inline(el):
 out=escape(norm(el.text))
 for child in el:
  tag=child.tag; k=inline(child)
  if tag in ('strong','b'): out+='<b>'+k+'</b>'
  elif tag in ('em','i'): out+='<i>'+k+'</i>'
  elif tag=='code': out+='<font name="Mono" size="9">'+k+'</font>'
  elif tag=='sup': out+='<super>'+k+'</super>'
  elif tag=='a':
   if 'footnote-back' in child.get('class',''): pass
   else:
    url=child.get('href','')
    if url.startswith(('http://','https://')): out+='<link href='+quoteattr(url)+' color="#28634e">'+k+'</link>'
    elif 'footnote-ref' in child.get('class',''): out+='<super><font color="#725247">'+escape(child.text_content())+'</font></super>'
    else: out+=k
  elif tag=='br': out+='<br/>'
  else: out+=k
  out+=escape(norm(child.tail))
 return out.strip()
story=[Spacer(1,10),PageBreak()]
notesec=root.find('.//section[@id="footnotes"]')
def add_pre(el):
 s=el.text_content().rstrip('\n')
 cols=max([len(q) for q in s.splitlines()] or [0])
 fontsize=min(8.7,max(7.5,(WIDTH-16)/(max(cols,1)*.605)))
 # wrap only if extreme lines, keeping the body/payload intact
 st=ParagraphStyle('Code',fontName='Mono',fontSize=fontsize,leading=fontsize*1.35,textColor=INK,backColor=colors.HexColor('#f0eee8'),borderPadding=6,spaceAfter=11)
 flow=Preformatted(s,st,maxLineLength=max(1,int((WIDTH-15)/(fontsize*.605))))
 flow.keepWithNext=True
 story.append(KeepTogether([flow]))
def list_items(el,sty=liststyle,depth=0):
 if el is None:return
 from copy import deepcopy
 for i,li in enumerate(el.findall('li'),1):
  prefix=str(i)+'. ' if el.tag=='ol' else '• '
  clone=deepcopy(li)
  for nested in clone.xpath('./ul|./ol'):nested.getparent().remove(nested)
  val=inline(clone)
  if val:story.append(Paragraph(escape(prefix)+val,ParagraphStyle('Nested',parent=sty,leftIndent=13+10*depth,firstLineIndent=-10)))
  for nested in li.xpath('./ul|./ol'):list_items(nested,sty,depth+1)
def table(el):
 rows=[]
 for j,tr in enumerate(el.xpath('.//tr')):
  rows.append([Paragraph(inline(td),tablehead if j==0 else tablefont) for td in tr if td.tag in ('td','th')])
 if rows:
  tbl=LongTable(rows,colWidths=([WIDTH*.13,WIDTH*.40,WIDTH*.18,WIDTH*.29] if len(rows[0])==4 else [WIDTH/len(rows[0])]*len(rows[0])),repeatRows=1,hAlign='LEFT')
  tbl.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),INK),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#f5f2ec')]),('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('LINEBELOW',(0,0),(-1,0),.7,ACC),('LINEBELOW',(0,1),(-1,-1),.3,colors.HexColor('#dedbd4'))]))
  story.append(tbl);story.append(Spacer(1,10))
for el in root:
 tag=el.tag
 if tag=='section' and el.get('id')=='footnotes':
  if not any(x.text_content()=='Notes' for x in root if x.tag=='h1'):list_items(el.find('ol'),note)
  continue
 if tag=='p':
  if False:continue
  content=inline(el)
  if content: story.append(Paragraph(content,S))
 elif tag=='h1':
  title=el.text_content()
  if False:
   story.append(PageBreak())
  story.append(Paragraph(escape(title),h1))
  if title=='Notes' and notesec is not None:list_items(notesec.find('ol'),note)
 elif tag in ('h2','h3'):story.append(Paragraph(escape(el.text_content()),h2))
 elif tag in ('ol','ul'):list_items(el)
 elif tag=='pre':add_pre(el)
 elif tag=='div' and el.find('.//pre') is not None:add_pre(el.find('.//pre'))
 elif tag=='table':table(el)
 elif tag=='blockquote':
  story.append(Paragraph(inline(el),ParagraphStyle('Quote',parent=S,leftIndent=14,textColor=MUT,fontName='BookItalic')))
 else:
  c=inline(el)
  if c:story.append(Paragraph(c,S))
def first(c,doc):
 c.saveState();c.setFillColor(PAPER);c.rect(0,0,W,H,fill=1,stroke=0)
 c.setFillColor(INK);c.rect(21,H-27,9,13,fill=1,stroke=0);c.setFont('SansBold',8);c.drawString(36,H-24,'LA PESTAÑA D’AXLFC')
 c.setStrokeColor(INK);c.line(31,H-48,W-31,H-48)
 c.setFont('Sans',8);c.setFillColor(MUT);c.drawString(34,H-69,'QUADERNS / VOLUM '+VOL)
 c.setFillColor(ACC);c.rect(34,H-155,58,4,fill=1,stroke=0)
 def draw_wrapped(t,font,size,start,leading):
  c.setFont(font,size);line='';y=start
  for word in t.split():
   new=(line+' '+word).strip()
   if line and pdfmetrics.stringWidth(new,font,size)>W-68:
    c.drawString(34,y,line);y-=leading;line=word
   else:line=new
  if line:c.drawString(34,y,line)
  return y-leading
 c.setFillColor(INK);y=draw_wrapped(TITLE,'BookBold',28,H-207,35)
 draw_wrapped(SUB,'BookItalic',15,min(H-300,y-10),22)
 c.setFillColor(INK);c.setFont('SansBold',11);c.drawString(35,137,'AXLFC')
 c.setFont('Sans',8);c.setFillColor(ACC);c.drawString(35,98,'EDICIÓ '+VERSION+' · DESCÀRREGA GRATUÏTA')
 c.setFillColor(MUT);c.drawString(35,80,'Gener de 2027 · Tots els drets reservats')
 c.setStrokeColor(INK);c.line(34,53,W-34,53);c.restoreState()
def later(c,doc):
 c.saveState();c.setFont('Sans',7);c.setFillColor(MUT);c.drawString(L,H-27,TITLE.upper())
 c.drawRightString(W-R,H-27,'EDICIÓ '+VERSION)
 c.setStrokeColor(colors.HexColor('#d2cbbd'));c.line(L,H-34,W-R,H-34)
 c.line(L,37,W-R,37);c.drawString(L,24,'LA PESTAÑA / AXLFC');c.drawRightString(W-R,24,str(doc.page-1));c.restoreState()
doc=SimpleDocTemplate(str(p/'text.pdf'),pagesize=A5,leftMargin=L,rightMargin=R,topMargin=T,bottomMargin=B,title=TITLE+' - edició '+VERSION,author='Axlfc (amb assistència d’IA)')
doc.build(story,onFirstPage=first,onLaterPages=later)
