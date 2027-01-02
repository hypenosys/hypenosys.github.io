#!/usr/bin/env python3
"""Build a narrow overlay from nine reviewed Markdown sources; no deployment."""
from pathlib import Path
import argparse, csv, hashlib, html, io, json, os, re, shutil, subprocess, sys, tempfile, time, unicodedata, zipfile
import yaml
from lxml import html as lh
DATE='2027-01-02'; RIGHTS='© 2027 Axlfc. Tots els drets reservats. Descàrrega gratuïta per a lectura personal. Els drets de les obres i els materials de tercers no es modifiquen.'
LIB=Path('la-pestana/biblioteca'); ROMAN='i ii iii iv v vi vii viii ix'.split()
FORM={'md':'text/markdown','txt':'text/plain','csv':'text/csv','tex':'application/x-tex','pdf':'application/pdf','epub':'application/epub+zip'}
os.environ.update(SOURCE_DATE_EPOCH='1798848000',TZ='UTC',LC_ALL='C.UTF-8');time.tzset()
def run(cmd):return subprocess.check_output(cmd,stderr=subprocess.PIPE).decode()
def dump(obj):return json.dumps(obj,ensure_ascii=False,indent=2)+'\n'
def save(p,s):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def norm(s):return ''.join(c.casefold() for c in unicodedata.normalize('NFKC',s) if c.isalnum())
def blocks(doc):
 for e in doc.xpath('.//h1|.//h2|.//h3|.//h4|.//h5|.//h6|.//p[not(ancestor::li)]|.//li[not(ul|ol)]|.//td|.//th|.//pre'):
  t=e.text_content().replace('↩','')
  if len(norm(t))>3:yield t
def generate(args):
 base,stage,src=args.base,args.stage,args.source
 if stage.exists():raise ValueError('Refuse overwrite')
 stage.mkdir(parents=True);proof=stage.parent/(stage.name+'-proof');proof.mkdir()
 cat=json.loads((base/LIB/'catalog.json').read_text());old=cat['records'][:];new=[];results=[]
 for i,roman in enumerate(ROMAN,1):
  ref=f'LP-AX-{i:03d}';v='1.1.0' if i<=6 else '1.0.0';vp='v1.1' if i<=6 else 'v1';rel=Path('registre')/ref.lower()/vp;directory=stage/LIB/rel;directory.mkdir(parents=True)
  raw=(src/f'Quaderns_{roman}_candidata.md').read_text()
  match=re.match(r'\A---\s*\n(.*?)\n---\s*\n',raw,re.S)
  if match:
   front=yaml.safe_load(match[1]);title=front['title'];sub=front['subtitle'];body=raw[match.end():]
  else:
   title=re.search(r'^# (.*)$',raw,re.M)[1];sub=re.search(r'^\*\*(.+?)\*\*$',raw,re.M)[1];body=raw
  if i==7:body=body.replace('edició candidata; manuscrit de referència','edició editorial revisada')
  md='---\n'+f'title: {json.dumps(title,ensure_ascii=False)}\nsubtitle: {json.dumps(sub,ensure_ascii=False)}\nauthor: Axlfc\nlang: ca\ndate: {DATE}\nversion: {v}\nrights: {json.dumps(RIGHTS,ensure_ascii=False)}\n---\n\n'+body
  save(directory/'text.md',md); cmd=['pandoc',str(directory/'text.md'),'-f','markdown'];doc=run(cmd+['-t','html5']); work=proof/ref;work.mkdir()
  save(work/'vol3.html',doc);run([sys.executable,str(Path(__file__).with_name('pdf_template.py')),str(work),title,sub,roman.upper(),v]);shutil.copyfile(work/'text.pdf',directory/'text.pdf')
  pages=int(re.search(r'^Pages:\s+(\d+)',run(['pdfinfo',str(directory/'text.pdf')]),re.M)[1])
  run(['pdftoppm','-f','1','-l','1','-r','150','-png','-singlefile',str(directory/'text.pdf'),str(directory/'cover')])
  plain=run(cmd+['-t','plain','--wrap=none']);save(directory/'text.txt',title+'\n'+sub+'\nAxlfc · Edició '+v+' (2027)\n\n'+plain)
  tex=run(cmd+['-t','latex','-s','--top-level-division=chapter','-V','documentclass=book','-V','papersize=a5','-V','mainfont=DejaVu Serif','-V','monofont=DejaVu Sans Mono']);save(directory/'text.tex',tex)
  chunks=re.split(r'(?m)^# (.+)$',body);rows=[]
  if chunks[0].strip():rows.append(('Frontispici',chunks[0]))
  for j in range(1,len(chunks),2):rows.append((chunks[j],chunks[j+1]))
  with (directory/'text.csv').open('w',newline='') as f:
   writer=csv.writer(f);writer.writerow(['record_id','version','section_number','section_title','markdown']);writer.writerows((ref,v,j,h,b) for j,(h,b) in enumerate(rows,1))
  run(cmd+['-t','epub3','--epub-cover-image='+str(directory/'cover.png'),'--metadata=identifier:'+ref+'-'+v,'-o',str(work/'raw.epub')])
  with zipfile.ZipFile(work/'raw.epub') as zr,zipfile.ZipFile(directory/'text.epub','w') as zw:
   for name in ['mimetype']+sorted(set(zr.namelist())-{'mimetype'}):
    data=zr.read(name);zi=zipfile.ZipInfo(name,(2027,1,2,0,0,0));zi.compress_type=zipfile.ZIP_STORED if name=='mimetype' else zipfile.ZIP_DEFLATED;zw.writestr(zi,data)
  textpdf=norm(' '.join(re.sub(r'^.* EDICIÓ 1\.[01]\.0\nLA PESTAÑA / AXLFC \d+\n','',p) for p in run(['pdftotext','-raw',str(directory/'text.pdf'),'-']).split('\f')))
  root=lh.fragment_fromstring(doc,create_parent='div');leaves=list(blocks(root))
  missing_pdf=[t for t in leaves if norm(t) not in textpdf]
  sourcecopy=lh.fragment_fromstring(doc,create_parent='div')
  for a in sourcecopy.xpath('.//a[contains(@class,"footnote-ref") or contains(@class,"footnote-back")]'):a.drop_tree()
  with zipfile.ZipFile(directory/'text.epub') as z:
   epubdocs=[lh.fromstring(z.read(x)) for x in sorted(z.namelist()) if x.endswith('.xhtml')]
   for h in epubdocs:
    for a in h.xpath('.//a[contains(@class,"footnote-ref") or contains(@class,"footnote-back")]'):a.drop_tree()
   textepub=norm(' '.join(h.text_content() for h in epubdocs))
  missing_epub=[t for t in blocks(sourcecopy) if norm(t) not in textepub]
  if missing_pdf or missing_epub:raise ValueError(f'{ref}: unmatched substantive blocks, PDF={len(missing_pdf)}, EPUB={len(missing_epub)}')
  # Footnote markers may be moved and headers split pages: record unmatched blocks explicitly.
  result={'id':ref,'pages':pages,'blocks':len(leaves),'pdf_unmatched':missing_pdf,'epub_unmatched':missing_epub,'tex_compile':'NOT_RUN'}
  if not args.skip_tex_check:
   proc=subprocess.run(['xelatex','-no-shell-escape','-interaction=nonstopmode','-halt-on-error','-output-directory='+str(work),str(directory/'text.tex')],cwd=work,stdout=subprocess.PIPE,stderr=subprocess.STDOUT);(work/'xelatex-console.log').write_bytes(proc.stdout)
   result['tex_compile']='PASS' if proc.returncode==0 and b'Missing character:' not in proc.stdout else 'FAIL'
  results.append(result)
  oldrecord=next((x for x in old if x['id']==ref),None);template=base/LIB/'registre'/((ref.lower()+'/v1') if oldrecord else 'lp-ax-003/v1')
  meta=json.loads((template/'metadata.json').read_text());url='https://hypenosys.com/'+str(LIB/rel)+'/'
  desc=meta['description'] if oldrecord else {'vii':'Assaig sobre l’evolució d’Internet i l’economia de l’atenció.','viii':'Assaig sobre el generalisme, els límits de l’especialització i l’aprenentatge transversal.','ix':'Assaig sobre el fracàs, la memòria i el llegat dels projectes.'}[roman]
  credit=meta['creditText'] if oldrecord else 'Assaig i investigació amb assistència d’IA de Mia; revisió editorial amb assistència d’IA de Paco; responsabilitat editorial d’Axlfc. Edició no revisada per parells.'
  files=[];enc=[]
  for ext,mime in FORM.items():
   f=directory/('text.'+ext);entry=dict(name=f.name,bytes=f.stat().st_size,sha256=sha(f),mediaType=mime);files.append(entry);enc.append({'@type':'MediaObject','name':f.name,'encodingFormat':mime,'contentUrl':url+f.name,'contentSize':f'{f.stat().st_size} bytes','sha256':entry['sha256']})
  citation=f'Axlfc. (2027). {title}: {sub} (v{v}). La Pestaña. {ref}. {url}'
  meta.update({'@id':url,'identifier':ref,'name':title,'alternateName':sub,'description':desc,'version':v,'bookEdition':v,'datePublished':DATE,'dateModified':DATE,'numberOfPages':pages,'license':url+'#drets','image':url+'cover.png','citation':citation,'encoding':enc,'creditText':credit,'creativeWorkStatus':f'Edició editorial v{v} en previsualització DEV, no revisada per parells'})
  if not oldrecord:meta['keywords']={'vii':['Internet','atenció','xarxes'],'viii':['generalisme','especialització','aprenentatge'],'ix':['projectes','fracàs','memòria']}[roman]
  save(directory/'metadata.json',dump(meta));save(directory/'SHA256SUMS.txt',''.join(f'{x["sha256"]}  {x["name"]}\n' for x in files)+sha(directory/'cover.png')+'  cover.png\n')
  save(directory/'citation.bib',f'@book{{axlfc2027vol{roman},\n  author = {{Axlfc}},\n  title = {{{title}: {sub}}},\n  year = {{2027}},\n  edition = {{{v}}},\n  publisher = {{La Pestaña}},\n  url = {{{url}}},\n  note = {{{ref}; no revisada per parells}}\n}}\n')
  rec=dict(oldrecord or cat['records'][3]);rec.update(id=ref,title=title,subtitle=sub,canonical=url,licenseUrl=url+'#drets',pagesA5=pages,metadata=url+'metadata.json',cover=url+'cover.png',files=files,date=DATE,version=v)
  if oldrecord:rec['previousVersion']=oldrecord['canonical']
  new.append(rec)
  esc=html.escape;downloads=''.join(f'<li><a href="./{x["name"]}" download>{x["name"].split(".")[1].upper()} · {x["bytes"]} bytes</a><code title="SHA-256">{x["sha256"]}</code></li>' for x in files);chapters=[x.text_content() for x in root.xpath('.//h1|.//h2') if x.text_content().startswith('Capítol')]
  history=f'<p><a href="{esc(oldrecord["canonical"].replace("https://hypenosys.com",""))}">Edició anterior 1.0.0</a></p>' if oldrecord else '<p>1.0.0 · Edició inicial.</p>'
  team='<p>RETURN: autoria col·lectiva de l’equip, sense atribuir rols individuals no verificats.</p>' if i==2 else ''
  page=f'''---\nlayout: null\nsitemap: false\n---\n<!doctype html><html lang="ca"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>{esc(title)} · La Pestaña</title><link rel="canonical" href="{url}"><link rel="stylesheet" href="/la-pestana/editorial.css"><link rel="stylesheet" href="/la-pestana/biblioteca/biblioteca.css"><meta name="citation_title" content="{esc(title,quote=True)}"><meta name="citation_author" content="Axlfc"><meta name="citation_publication_date" content="2027/01/02"><meta name="citation_pdf_url" content="{url}text.pdf"><link rel="alternate" href="./metadata.json" type="application/ld+json"><script type="application/ld+json">{json.dumps(meta,ensure_ascii=False)}</script></head><body><a class="skip" href="#contenido">Salta al contingut</a><header class="masthead"><div class="wrap mast-inner"><a class="wordmark" href="/la-pestana/">La Pestaña</a><nav aria-label="Navegació editorial"><a href="/la-pestana/axlfc/">Axlfc</a><a href="/la-pestana/biblioteca/">Biblioteca</a></nav></div></header><main id="contenido" tabindex="-1"><article class="wrap section lib-record"><p class="eyebrow">{ref} / V{v} / VOLUM {roman.upper()}</p><div class="lib-cover-card"><img class="lib-cover-img" src="./cover.png" width="875" height="1241" alt="Coberta de {esc(title)}"><div><h1>{esc(title)}</h1><p class="lead">{esc(sub)}</p><p>Axlfc · {DATE} · v{v} · {pages} pàgines A5</p><p>Descàrrega gratuïta · <a href="#drets">Tots els drets reservats</a></p></div></div><p class="note">Edició editorial no revisada per parells. No hi ha DOI, ISBN ni ORCID verificat.</p><section><h2>Resum</h2><p>{esc(desc)}</p></section><section><h2>Índex</h2><ol>{''.join('<li>'+esc(c)+'</li>' for c in chapters)}</ol></section><section><h2>Autoria i crèdits</h2><p>{esc(credit)}</p>{team}</section><section id="drets"><h2>Drets i ús</h2><p>{esc(RIGHTS)}</p></section><section id="fitxers"><h2>Fitxers de l’edició</h2><p>Sis formats de la mateixa font Markdown.</p><ul class="lib-download">{downloads}</ul><p><a href="./metadata.json" type="application/ld+json">Metadades JSON-LD</a> · <a href="./SHA256SUMS.txt" download>Manifest SHA-256</a></p></section><section id="citacio"><h2>Citació recomanada</h2><p class="lib-cite">{esc(citation)}</p><p><a href="./citation.bib" download>Exporta BibTeX</a></p><h3>Historial de versions</h3>{history}<p>Les edicions són immutables.</p><p><a href="/la-pestana/biblioteca/">Torna a la biblioteca →</a></p></section></article></main></body></html>'''
  save(directory/'index.html',page);print(ref,pages,len(leaves),len(missing_pdf),len(missing_epub),result['tex_compile'],flush=True)
 cat['records']+=new;save(stage/LIB/'catalog.json',dump(cat));save(proof/'report.json',dump(results))
 if not args.skip_tex_check and any(r['tex_compile']!='PASS' for r in results):raise RuntimeError('TeX compilation gate failed; inspect private proof logs; do not publish staging')
 # Existing cards updated without duplicating older editions.
 cards=[];links=[]
 for r in new:
  rel=r['canonical'].split('/biblioteca/')[1];title=html.escape(r['title']);sub=html.escape(r['subtitle']);roman=ROMAN[int(r['id'][-3:])-1].upper()
  cards.append(f'<article class="lib-cover-card lib-book"><img class="lib-cover-img" src="./{rel}cover.png" width="875" height="1241" alt="Coberta de {title}"><div><p class="series">AXLFC · VOLUM {roman} · DESCÀRREGA GRATUÏTA</p><h3>{title}</h3><p><strong>{sub}</strong></p><p>{r["id"]} · v{r["version"]} · {r["pagesA5"]} pàgines A5 · Tots els drets reservats</p><a class="primary" href="./{rel}">Llegeix la fitxa i descarrega →</a></div></article>')
  links.append(f'<li><a href="../biblioteca/{rel}">{title}</a> · Volum {roman}</li>')
 library=(base/LIB/'index.html').read_text().replace('Sis volums dels Quaderns','Nou volums dels Quaderns');library,n=re.subn(r'<article class="lib-cover-card lib-book">.*?</article>(?=<h3 class="lib-demo-title">)',lambda _:''.join(cards),library,count=1,flags=re.S);assert n==1;save(stage/LIB/'index.html',library)
 profile=(base/'la-pestana/axlfc/index.html').read_text().replace('Els sis volums dels Quaderns','Els nou volums dels Quaderns');profile,n=re.subn(r'<li><a href="../biblioteca/registre/lp-ax-001/v1/">.*?</li>(?=</ul>)',lambda _:''.join(links),profile,count=1,flags=re.S);assert n==1;save(stage/'la-pestana/axlfc/index.html',profile)
 config=(base/'_config.yml').read_text();hdr=(base/'_headers').read_text().replace('only these twelve URLs','only explicit immutable edition URLs')
 for r in new:
  rel=r['canonical'].replace('https://hypenosys.com/','');config+='  - '+rel+'text.md\n'
  for ext in ('md','txt'):hdr+=f'\n/{rel}text.{ext}\n  Content-Type: {FORM[ext]}; charset=utf-8\n  Content-Disposition: attachment; filename="{r["id"].lower()}-v{r["version"]}.{ext}"\n  X-Robots-Tag: noindex\n'
 save(stage/'_config.yml',config);save(stage/'_headers',hdr)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',type=lambda x:Path(x).resolve(),required=True);p.add_argument('--source',type=lambda x:Path(x).resolve(),required=True);p.add_argument('--stage',type=lambda x:Path(x).resolve(),required=True);p.add_argument('--skip-tex-check',action='store_true');generate(p.parse_args())
