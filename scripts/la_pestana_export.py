#!/usr/bin/env python3
"""Deterministic starter exporter for La Pestaña quaderns.

Requires Python 3.11+ and reportlab==4.4.10. No network or secrets.
Canonical source: UTF-8 Markdown with title, author / ID / version / date line,
notice, and H2 sections (one or more paragraphs). The example is short; long
publications require independent pagination, accessibility and EPUB validation.
"""
import argparse
import csv
import hashlib
import html
import io
import re
import zipfile
import xml.etree.ElementTree as ET
from datetime import date
from pathlib import Path
from reportlab.lib.pagesizes import A5
from reportlab.pdfgen import canvas
from reportlab.lib.utils import simpleSplit

def parse_source(md):
    parts=md.strip().split("\n\n")
    title=parts[0].removeprefix("# ")
    author,meta=parts[1].split(" · ",1)
    ident,version,published=meta.split(" / ")
    assert re.fullmatch(r"LP-[A-Z0-9-]+",ident)
    assert re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+",version)
    date.fromisoformat(published)
    notice=parts[2]
    paras=[]
    for part in parts[3:]:
        if part.startswith("## "):
            # Canonical starter stores a heading followed by a blank line.
            paras.append([part[3:],""])
        elif part.startswith("Llicència:"):
            break
        elif paras:
            paras[-1][1]+=(" " if paras[-1][1] else "")+part
    assert paras and all(a and b for a,b in paras)
    assert parts[-1]=="Llicència: CC BY 4.0 — https://creativecommons.org/licenses/by/4.0/"
    return title,author,ident,version,published,notice,meta,paras

def export(md):
    title,author,ident,version,published,notice,meta,paras=parse_source(md)
    txt=md.replace("## ","").replace("# ","")
    cbuf=io.StringIO()
    w=csv.writer(cbuf,lineterminator="\n")
    w.writerow(["id","version","section","text"])
    w.writerows([[ident,version[1:],a,b] for a,b in paras])
    # LaTeX source remains editable; escape command delimiters from editorial text.
    def latex(s):
        return "".join({"\\":"\\textbackslash{}","{":"\\{","}":"\\}","$":"\\$","&":"\\&","#":"\\#","_":"\\_","%":"\\%","~":"\\textasciitilde{}","^":"\\textasciicircum{}"}.get(c,c) for c in s)
    tex="\\documentclass[11pt,a5paper]{article}\n\\usepackage[T1]{fontenc}\n\\usepackage[utf8]{inputenc}\n\\usepackage[catalan]{babel}\n\\title{"+latex(title)+"}\n\\author{"+latex(author)+"}\n\\date{"+published+"}\n\\begin{document}\n\\maketitle\n"+latex(notice)+"\n\n"+"\n\n".join("\\section{"+latex(a)+"}\n"+latex(b) for a,b in paras)+"\n\nLlicència CC BY 4.0. "+latex(meta)+"\n\\end{document}\n"
    buf=io.BytesIO()
    cv=canvas.Canvas(buf,pagesize=A5,invariant=1,pageCompression=1)
    cv.setTitle(title)
    cv.setAuthor(author)
    width,height=A5
    def header(page):
        cv.setFillColorRGB(.20,.24,.20)
        cv.rect(0,height-14,width,14,fill=1,stroke=0)
        cv.setFont("Helvetica-Bold",9)
        cv.drawString(32,height-36,"LA PESTAÑA / QUADERNS")
        if page>1:
            cv.setFont("Helvetica",9)
            cv.drawString(32,height-52,meta)
        return height-72
    def footer(page):
        cv.setFont("Helvetica",8);cv.drawString(32,26,"CC BY 4.0 / "+str(page));cv.showPage()
    page=1;header(page)
    cv.setFont("Helvetica-Bold",22)
    y=height-68
    for line in simpleSplit(title,"Helvetica-Bold",22,width-64):
        cv.drawString(32,y,line);y-=26
    cv.setFont("Helvetica",9);cv.drawString(32,y+8,meta);y-=12
    # Match the canonical sample layout; continue across pages when necessary.
    for line in simpleSplit(author+" — "+notice,"Helvetica",9,width-64):
        cv.drawString(32,y,line);y-=12
    y-=12
    for a,t in paras:
        if y<75:
            footer(page);page+=1;y=header(page)
        cv.setFont("Helvetica-Bold",11)
        for line in simpleSplit(a,"Helvetica-Bold",11,width-64):
            cv.drawString(32,y,line);y-=15
        cv.setFont("Helvetica",10)
        for line in simpleSplit(t,"Helvetica",10,width-64):
            if y<45:
                footer(page);page+=1;y=header(page);cv.setFont("Helvetica",10)
            cv.drawString(32,y,line);y-=13
        y-=12
    footer(page);cv.save();pdf=buf.getvalue()
    esc=html.escape
    container='<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
    content='<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xml:lang="ca" lang="ca"><head><title>'+esc(title)+'</title></head><body><h1>'+esc(title)+'</h1><p>'+esc(author+" · "+meta)+'</p><p>'+esc(notice)+'</p>'+''.join('<section id="s'+str(i)+'"><h2>'+esc(a)+'</h2><p>'+esc(t)+'</p></section>' for i,(a,t) in enumerate(paras,1))+'<p>CC BY 4.0</p></body></html>'
    nav='<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="ca"><head><title>Índex</title></head><body><nav epub:type="toc" id="toc"><h1>Índex</h1><ol>'+''.join('<li><a href="content.xhtml#s'+str(i)+'">'+esc(a)+'</a></li>' for i,(a,t) in enumerate(paras,1))+'</ol></nav></body></html>'
    opf='<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" unique-identifier="pubid" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="pubid">urn:hypenosys:la-pestana:'+esc(ident)+':'+esc(version)+'</dc:identifier><dc:title>'+esc(title)+'</dc:title><dc:language>ca</dc:language><dc:creator>'+esc(author)+'</dc:creator><dc:rights>CC BY 4.0</dc:rights><meta property="dcterms:modified">'+published+'T00:00:00Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="text" href="content.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="text"/></spine></package>'
    z=io.BytesIO()
    d=date.fromisoformat(published)
    with zipfile.ZipFile(z,"w") as archive:
        for name,data in [("mimetype","application/epub+zip"),("META-INF/container.xml",container),("EPUB/package.opf",opf),("EPUB/nav.xhtml",nav),("EPUB/content.xhtml",content)]:
            info=zipfile.ZipInfo(name,date_time=(d.year,d.month,d.day,0,0,0))
            info.compress_type=zipfile.ZIP_STORED if name=="mimetype" else zipfile.ZIP_DEFLATED
            archive.writestr(info,data.encode("utf-8"))
    epub=z.getvalue()
    with zipfile.ZipFile(io.BytesIO(epub)) as archive:
        assert archive.testzip() is None and archive.namelist()[0]=="mimetype"
        for name in archive.namelist()[1:]:ET.fromstring(archive.read(name))
    return {"text.md":md.encode(),"text.txt":txt.encode(),"text.csv":cbuf.getvalue().encode(),"text.tex":tex.encode(),"text.pdf":pdf,"text.epub":epub}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("destination",type=Path)
    parser.add_argument("--check",action="store_true",help="compare only; do not write files")
    args=parser.parse_args()
    outputs=export(args.source.read_text(encoding="utf-8"))
    if not args.check:args.destination.mkdir(parents=True,exist_ok=True)
    manifest="".join(hashlib.sha256(data).hexdigest()+"  "+name+"\n" for name,data in outputs.items())
    outputs["SHA256SUMS.txt"]=manifest.encode()
    failed=[]
    for name,data in outputs.items():
        dest=args.destination/name
        if args.check:
            if not dest.is_file() or dest.read_bytes()!=data:failed.append(name)
        else:
            if dest.exists() and dest.read_bytes()!=data:raise SystemExit("REFUSED overwrite of existing version: "+str(dest))
            dest.write_bytes(data)
        print(name,hashlib.sha256(data).hexdigest())
    if failed:raise SystemExit("DIFFERENT: "+", ".join(failed))

if __name__=="__main__":main()
